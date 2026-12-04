
import { traktConfig } from "./trakt.config";
import { AppError } from "../../utils/AppError";
import type { TraktGetResult, TraktQuery } from "./trakt.types";

const MAX_BODY_BYTES = 2_000_000;
const USER_AGENT = "CineLogue/1.0";
const MIN_REQUEST_START_INTERVAL_MS = 650;
let requestQueue: Promise<void> = Promise.resolve();
let nextRequestStartAt = 0;

/** Space provider request starts across the entire backend process. */
async function waitForRequestSlot(): Promise<void> {
  let release!: () => void;
  const previous = requestQueue;
  requestQueue = new Promise<void>((resolve) => { release = resolve; });
  await previous;
  try {
    const delay = Math.max(0, nextRequestStartAt - Date.now());
    if (delay > 0) await new Promise<void>((resolve) => setTimeout(resolve, delay));
    nextRequestStartAt = Date.now() + MIN_REQUEST_START_INTERVAL_MS;
  } finally {
    release();
  }
}


const PROVIDER_UNAVAILABLE = () =>
  new AppError(
    502,
    "PROVIDER_UNAVAILABLE",
    "The movie data service is currently unavailable.",
  );

const BAD_PROVIDER_RESPONSE = () =>
  new AppError(
    502,
    "PROVIDER_BAD_RESPONSE",
    "The movie data service returned an unexpected response.",
  );

function isTimeout(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error.name === "TimeoutError" || error.name === "AbortError")
  );
}

function describeNetworkError(error: unknown): string {
  if (!(error instanceof Error)) {
    return "unknown error";
  }

  const cause = (error as Error & {
    cause?: { code?: unknown };
  }).cause;

  const code =
    typeof cause?.code === "string"
      ? cause.code
      : "unknown";

  return `${error.name} (${code})`;
}

/**
 * Restrict paths to known API-style relative paths.
 * Query parameters must be supplied separately through `params`.
 */
function isSafeApiPath(path: string): boolean {
  if (!path.startsWith("/") || path.startsWith("//")) {
    return false;
  }

  if (
    path.includes("\\") ||
    path.includes("?") ||
    path.includes("#") ||
    path.includes("%")
  ) {
    return false;
  }

  const segments = path.split("/");

  return segments.every(
    (segment) =>
      segment !== "." &&
      segment !== ".." &&
      /^[a-zA-Z0-9_-]*$/.test(segment),
  );
}

/**
 * Read response bodies incrementally.
 * Never allow the entire response to be buffered without a limit.
 */
async function readBoundedBody(
  response: Response,
): Promise<string> {
  const contentLength = response.headers.get("content-length");

  if (
    contentLength &&
    /^\d+$/.test(contentLength) &&
    Number(contentLength) > MAX_BODY_BYTES
  ) {
    throw BAD_PROVIDER_RESPONSE();
  }

  if (!response.body) {
    throw BAD_PROVIDER_RESPONSE();
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) {
        break;
      }

      totalBytes += value.byteLength;

      if (totalBytes > MAX_BODY_BYTES) {
        await reader.cancel().catch(() => undefined);
        throw BAD_PROVIDER_RESPONSE();
      }

      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const buffer = new Uint8Array(totalBytes);
  let offset = 0;

  for (const chunk of chunks) {
    buffer.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    return new TextDecoder("utf-8", {
      fatal: true,
    }).decode(buffer);
  } catch {
    throw BAD_PROVIDER_RESPONSE();
  }
}

function isJsonContentType(response: Response): boolean {
  const contentType = response.headers.get("content-type");

  if (!contentType) {
    return false;
  }

  const normalized = contentType
    .split(";")[0]
    .trim()
    .toLowerCase();

  return (
    normalized === "application/json" ||
    normalized.endsWith("+json")
  );
}

/**
 * Handles provider HTTP errors without exposing provider internals
 * to the API client.
 */
function handleProviderStatus(
  response: Response,
  path: string,
): TraktGetResult<never> | undefined {
  if (response.status === 404) {
    return { found: false };
  }

  if (response.status === 401 || response.status === 403) {
    console.error("[trakt] authorization rejected", {
      status: response.status,
      path,
      requestId: response.headers.get("x-request-id"),
      cfRay: response.headers.get("cf-ray"),
      server: response.headers.get("server"),
      contentType: response.headers.get("content-type"),
    });

    throw new AppError(
      502,
      "PROVIDER_ERROR",
      "The movie data service is temporarily unavailable.",
    );
  }

  if (response.status === 429) {
    const retryAfter = response.headers.get("Retry-After");

    console.warn("[trakt] rate limited", {
      path,
      retryAfter,
    });

    throw new AppError(
      503,
      "PROVIDER_RATE_LIMITED",
      "The movie data service is busy. Please try again shortly.",
      retryAfter
        ? { retryAfter }
        : undefined,
    );
  }

  if (!response.ok) {
    console.error("[trakt] unexpected HTTP response", {
      status: response.status,
      path,
      requestId: response.headers.get("x-request-id"),
      cfRay: response.headers.get("cf-ray"),
      server: response.headers.get("server"),
      contentType: response.headers.get("content-type"),
      retryAfter: response.headers.get("retry-after"),
      rateLimit: response.headers.get("x-ratelimit"),
      rateLimitLimit: response.headers.get("x-ratelimit-limit"),
      rateLimitRemaining: response.headers.get("x-ratelimit-remaining"),
      rateLimitReset: response.headers.get("x-ratelimit-reset"),
    });

    throw new AppError(
      502,
      "PROVIDER_ERROR",
      "The movie data service is temporarily unavailable.",
    );
  }

  return undefined;
}

async function fetchTrakt<T>(
  path: string,
  params: TraktQuery = {},
): Promise<TraktGetResult<T>> {
  /* =========================================================
     Configuration validation
  ========================================================= */

  if (!traktConfig.clientId) {
    throw new AppError(
      500,
      "TRAKT_NOT_CONFIGURED",
      "The movie data provider is not configured.",
    );
  }

  /* =========================================================
     Path validation
  ========================================================= */

  if (!isSafeApiPath(path)) {
    throw new AppError(
      500,
      "TRAKT_INVALID_PATH",
      "An invalid provider path was requested.",
    );
  }

  /* =========================================================
     URL construction and validation
  ========================================================= */

  const url = new URL(path, traktConfig.baseUrl);
  const baseUrl = new URL(traktConfig.baseUrl);

  // Defence-in-depth: the resolved URL must remain on the configured host.
  if (
    url.origin !== baseUrl.origin ||
    !url.pathname.startsWith(baseUrl.pathname)
  ) {
    throw new AppError(
      500,
      "TRAKT_INVALID_PATH",
      "An invalid provider path was requested.",
    );
  }

  /* =========================================================
     Query parameters
  ========================================================= */

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null) {
      url.searchParams.set(key, String(value));
    }
  }

  /* =========================================================
     Provider request
  ========================================================= */

  let response: Response;

  try {
    await waitForRequestSlot();
    response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "User-Agent": USER_AGENT,
        "trakt-api-version": traktConfig.apiVersion,
        "trakt-api-key": traktConfig.clientId,
      },
      redirect: "error",
      signal: AbortSignal.timeout(traktConfig.timeoutMs),
    });
  } catch (error) {
    if (isTimeout(error)) {
      console.error("[trakt] request timeout", {
        path,
        timeoutMs: traktConfig.timeoutMs,
      });

      throw new AppError(
        504,
        "PROVIDER_TIMEOUT",
        "The movie data service took too long to respond.",
      );
    }

    console.error("[trakt] network failure", {
      path,
      error: describeNetworkError(error),
    });

    throw PROVIDER_UNAVAILABLE();
  }

  /* =========================================================
     HTTP status handling
  ========================================================= */

  const statusResult = handleProviderStatus(response, path);

  if (statusResult) {
    return statusResult as TraktGetResult<T>;
  }

  /* =========================================================
     Response content validation
  ========================================================= */

  if (!isJsonContentType(response)) {
    console.error("[trakt] invalid content type", {
      path,
      contentType: response.headers.get("content-type"),
    });

    throw BAD_PROVIDER_RESPONSE();
  }

  /* =========================================================
     Bounded response body reading
  ========================================================= */

  let bodyText: string;

  try {
    bodyText = await readBoundedBody(response);
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    if (isTimeout(error)) {
      console.error("[trakt] response read timeout", {
        path,
        timeoutMs: traktConfig.timeoutMs,
      });

      throw new AppError(
        504,
        "PROVIDER_TIMEOUT",
        "The movie data service took too long to respond.",
      );
    }

    console.error("[trakt] response read failure", {
      path,
      error: describeNetworkError(error),
    });

    throw PROVIDER_UNAVAILABLE();
  }

  /* =========================================================
     Empty response validation
  ========================================================= */

  if (!bodyText.trim()) {
    console.error("[trakt] empty response body", {
      path,
    });

    throw BAD_PROVIDER_RESPONSE();
  }

  /* =========================================================
     JSON parsing
  ========================================================= */

  try {
    const data = JSON.parse(bodyText) as T;

    return {
      found: true,
      response: {
        data,
        headers: response.headers,
      },
    };
  } catch {
    console.error("[trakt] invalid JSON response", {
      path,
    });

    throw BAD_PROVIDER_RESPONSE();
  }
}


/* Process-local successful-response cache and in-flight request de-duplication. */
const responseCache = new Map<string, {
  expiresAt: number;
  value: TraktGetResult<unknown>;
}>();
const inFlightRequests = new Map<string, Promise<TraktGetResult<unknown>>>();
const MAX_CACHE_ENTRIES = 500;

function cacheTtlFor(path: string): number {
  if (/\/(movies|shows)\/[^/]+\/people$/.test(path)) return 12 * 60 * 60 * 1000;
  if (/\/(movies|shows)\/[^/]+$/.test(path)) return 6 * 60 * 60 * 1000;
  if (/\/(movies|shows)\/(popular|trending|anticipated)$/.test(path)) return 10 * 60 * 1000;
  if (/\/(search|genres)$/.test(path)) return 5 * 60 * 1000;
  return 2 * 60 * 1000;
}

function makeCacheKey(path: string, params: TraktQuery): string {
  const normalizedParams = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== null)
    .sort(([a], [b]) => a.localeCompare(b));
  return JSON.stringify([path, normalizedParams]);
}

function pruneCache(now: number): void {
  for (const [key, entry] of responseCache) {
    if (entry.expiresAt <= now) responseCache.delete(key);
  }
  while (responseCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey === undefined) break;
    responseCache.delete(oldestKey);
  }
}

export async function traktGet<T>(
  path: string,
  params: TraktQuery = {},
): Promise<TraktGetResult<T>> {
  const now = Date.now();
  const key = makeCacheKey(path, params);
  const cached = responseCache.get(key);

  if (cached && cached.expiresAt > now) {
    return cached.value as TraktGetResult<T>;
  }
  if (cached) responseCache.delete(key);

  const pending = inFlightRequests.get(key);
  if (pending) return pending as Promise<TraktGetResult<T>>;

  const request = fetchTrakt<T>(path, params)
    .then((result) => {
      if (result.found) {
        pruneCache(Date.now());
        responseCache.set(key, {
          expiresAt: Date.now() + cacheTtlFor(path),
          value: result as TraktGetResult<unknown>,
        });
      }
      return result;
    })
    .finally(() => inFlightRequests.delete(key));

  inFlightRequests.set(key, request as Promise<TraktGetResult<unknown>>);
  return request;
}
