import { traktConfig } from "./trakt.config";
import { AppError } from "../../utils/AppError";
import type { TraktGetResult, TraktQuery } from "./trakt.types";

const MAX_BODY_CHARS = 2_000_000;

function isTimeout(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error.name === "TimeoutError" || error.name === "AbortError")
  );
}

function describeNetworkError(error: unknown): string {
  if (error instanceof Error) {
    const cause = (error as { cause?: { code?: unknown } }).cause;
    const code = typeof cause?.code === "string" ? cause.code : "unknown";
    return `${error.name} (${code})`;
  }
  return "unknown error";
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

  // Only allow relative API paths to prevent accidental host overrides.
  if (!path.startsWith("/") || path.startsWith("//")) {
    throw new AppError(
      500,
      "TRAKT_INVALID_PATH",
      "An invalid provider path was requested.",
    );
  }

  const url = new URL(path, traktConfig.baseUrl);

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) {
      url.searchParams.set(key, String(value));
    }
  }

  let response: Response;
  let bodyText: string;

  try {
    response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "trakt-api-version": traktConfig.apiVersion,
        "trakt-api-key": traktConfig.clientId,
      },
      redirect: "error",
      signal: AbortSignal.timeout(traktConfig.timeoutMs),
    });

    bodyText = await response.text();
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
    throw new AppError(
      502,
      "PROVIDER_UNAVAILABLE",
      "The movie data service is currently unavailable.",
    );
  }

  if (response.status === 404) {
    return { found: false };
  }

  if (response.status === 401 || response.status === 403) {
    console.error(`[trakt] client credentials rejected (HTTP ${response.status}) on ${path}`);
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
      retryAfter ? { retryAfter } : undefined,
    );
  }

  if (response.status < 200 || response.status >= 300) {
    console.error(`[trakt] unexpected HTTP ${response.status} on ${path}`);
    throw new AppError(
      502,
      "PROVIDER_ERROR",
      "The movie data service is temporarily unavailable.",
    );
  }

  if (bodyText.length > MAX_BODY_CHARS) {
    console.error(`[trakt] response too large on ${path}`);
    throw new AppError(
      502,
      "PROVIDER_BAD_RESPONSE",
      "The movie data service returned an unexpected response.",
    );
  }

  try {
    const data = JSON.parse(bodyText) as T;
    return {
      found: true,
      response: { data, headers: response.headers },
    };
  } catch {
    console.error(`[trakt] invalid JSON on ${path}`);
    throw new AppError(
      502,
      "PROVIDER_BAD_RESPONSE",
      "The movie data service returned an unexpected response.",
    );
  }
}
