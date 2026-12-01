import { traktConfig } from "./trakt.config";
import { AppError } from "../../utils/AppError";
import type { TraktGetResult, TraktQuery } from "./trakt.types";

const MAX_BODY_BYTES = 2_000_000;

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
  if (!(error instanceof Error)) return "unknown error";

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

      if (done) break;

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

  if (!contentType) return false;

  const normalized = contentType
    .split(";")[0]
    .trim()
    .toLowerCase();

  return (
    normalized === "application/json" ||
    normalized.endsWith("+json")
  );
}

function handleProviderStatus(
  response: Response,
  path: string,
): TraktGetResult<never> | undefined {
  if (response.status === 404) {
    return { found: false };
  }

  if (response.status === 401 || response.status === 403) {
    console.error(
      `[trakt] credentials rejected (HTTP ${response.status}) on ${path}`,
    );

    throw new AppError(
      502,
      "PROVIDER_ERROR",
      "The movie data service is temporarily unavailable.",
    );
  }

  if (response.status === 429) {
    const retryAfter = response.headers.get("Retry-After");

    console.error(`[trakt] rate limited on ${path}`);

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
    console.error(
      `[trakt] unexpected HTTP ${response.status} on ${path}`,
    );

    throw new AppError(
      502,
      "PROVIDER_ERROR",
      "The movie data service is temporarily unavailable.",
    );
  }

  return undefined;
}

export async function traktGet<T>(
  path: string,
  params: TraktQuery = {},
): Promise<TraktGetResult<T>> {
  if (!traktConfig.clientId) {
    throw new AppError(
      500,
      "TRAKT_NOT_CONFIGURED",
      "The movie data provider is not configured.",
    );
  }

  if (!isSafeApiPath(path)) {
    throw new AppError(
      500,
      "TRAKT_INVALID_PATH",
      "An invalid provider path was requested.",
    );
  }

  const url = new URL(path, traktConfig.baseUrl);

  // Defence-in-depth: the resolved URL must remain on the configured host.
  const baseUrl = new URL(traktConfig.baseUrl);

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

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null) {
      url.searchParams.set(key, String(value));
    }
  }

  let response: Response;

  // Network request and status handling.
  try {
    response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "trakt-api-version": traktConfig.apiVersion,
        "trakt-api-key": traktConfig.clientId,
      },
      redirect: "error",
      signal: AbortSignal.timeout(traktConfig.timeoutMs),
    });
  } catch (error) {
    if (isTimeout(error)) {
      console.error(
        `[trakt] timed out after ${traktConfig.timeoutMs}ms on ${path}`,
      );

      throw new AppError(
        504,
        "PROVIDER_TIMEOUT",
        "The movie data service took too long to respond.",
      );
    }

    console.error(
      `[trakt] network error on ${path}: ${describeNetworkError(error)}`,
    );

    throw PROVIDER_UNAVAILABLE();
  }

  const statusResult = handleProviderStatus(response, path);

  if (statusResult) {
    return statusResult as TraktGetResult<T>;
  }

  // Only consume the body of successful responses.
  if (!isJsonContentType(response)) {
    console.error(`[trakt] unexpected content type on ${path}`);
    throw BAD_PROVIDER_RESPONSE();
  }

  let bodyText: string;

  try {
    bodyText = await readBoundedBody(response);
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    if (isTimeout(error)) {
      console.error(
        `[trakt] timed out reading response on ${path}`,
      );

      throw new AppError(
        504,
        "PROVIDER_TIMEOUT",
        "The movie data service took too long to respond.",
      );
    }

    console.error(
      `[trakt] response read failure on ${path}: ${describeNetworkError(error)}`,
    );

    throw PROVIDER_UNAVAILABLE();
  }

  if (!bodyText.trim()) {
    console.error(`[trakt] empty response body on ${path}`);
    throw BAD_PROVIDER_RESPONSE();
  }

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
    console.error(`[trakt] invalid JSON on ${path}`);
    throw BAD_PROVIDER_RESPONSE();
  }
}