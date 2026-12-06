
import { traktConfig } from "./trakt.config";
import { AppError } from "../../utils/AppError";
import type { TraktGetResult, TraktQuery } from "./trakt.types";

const MAX_BODY_BYTES = 2_000_000;
const USER_AGENT = "CineLogue/1.0";

// Process-local protection; public traktGet API remains unchanged.
const MAX_CONCURRENT_REQUESTS = 2;
const MAX_CACHE_ENTRIES = 1_000;
const STALE_CACHE_WINDOW_MS = 7 * 24 * 60 * 60 * 1_000;

type CachedResponse = {
  data: unknown;
  headers: [string, string][];
  expiresAt: number;
  staleUntil: number;
};

const responseCache = new Map<string, CachedResponse>();
const inFlightRequests = new Map<string, Promise<TraktGetResult<unknown>>>();
let activeRequests = 0;
let providerCooldownUntil = 0;
const requestWaiters: Array<() => void> = [];

function retryAfterMs(value: string | null): number {
  if (!value) return 60_000;
  const seconds = Number(value);
  if (Number.isFinite(seconds) && seconds >= 0) return Math.min(seconds * 1_000, 60 * 60 * 1_000);
  const date = Date.parse(value);
  return Number.isFinite(date) ? Math.max(0, Math.min(date - Date.now(), 60 * 60 * 1_000)) : 60_000;
}

function rateLimitedError(): AppError {
  const seconds = Math.max(1, Math.ceil((providerCooldownUntil - Date.now()) / 1_000));
  return new AppError(503, "PROVIDER_RATE_LIMITED", "The movie data service is cooling down. Please try again shortly.", { retryAfter: String(seconds) });
}

function releaseProviderSlot(): void {
  const next = requestWaiters.shift();
  if (next) {
    // Transfer the occupied slot directly to the next waiter.
    next();
  } else {
    activeRequests = Math.max(0, activeRequests - 1);
  }
}

async function withProviderSlot<T>(operation: () => Promise<T>): Promise<T> {
  if (Date.now() < providerCooldownUntil) throw rateLimitedError();

  let acquired = false;
  if (activeRequests < MAX_CONCURRENT_REQUESTS) {
    activeRequests += 1;
    acquired = true;
  } else {
    await new Promise<void>((resolve) => requestWaiters.push(resolve));
    acquired = true; // releaseProviderSlot transferred ownership.
  }

  if (Date.now() < providerCooldownUntil) {
    if (acquired) releaseProviderSlot();
    throw rateLimitedError();
  }

  try {
    return await operation();
  } finally {
    if (acquired) releaseProviderSlot();
  }
}

function cacheTtlMs(path: string): number {
  if (path.startsWith("/search/imdb/") || path.startsWith("/search/tmdb/")) {
    return 7 * 24 * 60 * 60 * 1_000;
  }
  if (path === "/movies/trending" || path === "/shows/trending") return 15 * 60 * 1_000;
  if (path === "/movies/popular" || path === "/shows/popular") return 30 * 60 * 1_000;
  if (path === "/movies/anticipated" || path === "/shows/anticipated") return 60 * 60 * 1_000;
  if (path.startsWith("/search/")) return 2 * 60 * 1_000;
  if (path.startsWith("/genres")) return 24 * 60 * 60 * 1_000;
  if (path.startsWith("/movies/") || path.startsWith("/shows/")) return 24 * 60 * 60 * 1_000;
  return 5 * 60 * 1_000;
}

function makeCacheKey(path: string, params: TraktQuery): string {
  const normalized = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== null)
    .sort(([a], [b]) => a.localeCompare(b));
  return JSON.stringify([path, normalized]);
}

function readCached<T>(key: string): TraktGetResult<T> | null {
  const entry = responseCache.get(key);
  if (!entry || entry.expiresAt <= Date.now()) return null;
  responseCache.delete(key);
  responseCache.set(key, entry);
  return { found: true, response: { data: entry.data as T, headers: new Headers(entry.headers) } };
}

function readStaleCached<T>(key: string): TraktGetResult<T> | null {
  const entry = responseCache.get(key);
  if (!entry || entry.staleUntil <= Date.now()) return null;
  return { found: true, response: { data: entry.data as T, headers: new Headers(entry.headers) } };
}

function writeCached<T>(key: string, path: string, result: TraktGetResult<T>): void {
  if (!result.found) return;
  const now = Date.now();
  const ttl = cacheTtlMs(path);
  responseCache.set(key, {
    data: result.response.data,
    headers: Array.from(result.response.headers.entries()),
    expiresAt: now + ttl,
    staleUntil: now + ttl + STALE_CACHE_WINDOW_MS,
  });
  while (responseCache.size > MAX_CACHE_ENTRIES) {
    const oldestKey = responseCache.keys().next().value;
    if (!oldestKey) break;
    responseCache.delete(oldestKey);
  }
}

function canUseStaleCache(error: unknown): boolean {
  return error instanceof AppError && error.code.startsWith("PROVIDER_");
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
    providerCooldownUntil = Math.max(providerCooldownUntil, Date.now() + retryAfterMs(retryAfter));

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
    });

    throw new AppError(
      502,
      "PROVIDER_ERROR",
      "The movie data service is temporarily unavailable.",
    );
  }

  return undefined;
}

async function performTraktGet<T>(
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

  // Capture the validated value so TypeScript keeps the string narrowing
  // inside the asynchronous fetch callback below.
  const traktClientId = traktConfig.clientId;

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
    response = await withProviderSlot(() => fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "User-Agent": USER_AGENT,
        "trakt-api-version": traktConfig.apiVersion,
        "trakt-api-key": traktClientId,
      },
      redirect: "error",
      signal: AbortSignal.timeout(traktConfig.timeoutMs),
    }));
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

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


// Exposed for deterministic unit-test isolation; not used by application routes.
export function resetTraktClientStateForTests(): void {
  responseCache.clear();
  inFlightRequests.clear();
  providerCooldownUntil = 0;
  activeRequests = 0;
  requestWaiters.splice(0, requestWaiters.length);
}

// Cache, deduplicate and serve stale catalogue data when the provider is unavailable.
export async function traktGet<T>(
  path: string,
  params: TraktQuery = {},
): Promise<TraktGetResult<T>> {
  const key = makeCacheKey(path, params);
  const cached = readCached<T>(key);
  if (cached) return cached;

  const existing = inFlightRequests.get(key);
  if (existing) return existing as Promise<TraktGetResult<T>>;

  const request = performTraktGet<T>(path, params)
    .then((result) => {
      writeCached(key, path, result);
      return result;
    })
    .catch((error: unknown) => {
      if (canUseStaleCache(error)) {
        const stale = readStaleCached<T>(key);
        if (stale) {
          console.warn("[trakt] serving stale cached response after provider failure", { path });
          return stale;
        }
      }
      throw error;
    })
    .finally(() => inFlightRequests.delete(key));

  inFlightRequests.set(key, request as Promise<TraktGetResult<unknown>>);
  return request;
}
