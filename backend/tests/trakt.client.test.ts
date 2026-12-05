import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "../src/utils/AppError";

const { config } = vi.hoisted(() => ({
  config: {
    clientId: "test-trakt-client-id",
    baseUrl: "https://api.trakt.test",
    apiVersion: "2",
    timeoutMs: 1500,
  },
}));

vi.mock("../src/integrations/trakt/trakt.config", () => ({
  traktConfig: config,
}));

import { traktGet } from "../src/integrations/trakt/trakt.client";

const fetchMock = vi.fn();

function jsonResponse(status: number, body: unknown, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });
}

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Trakt HTTP client", () => {
  it("sends the required headers and returns parsed provider data", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { title: "The Matrix" }));

    const result = await traktGet<{ title: string }>("/movies/603", { extended: "full" });

    expect(result.found).toBe(true);
    if (!result.found) throw new Error("Expected provider result");
    expect(result.response.data).toEqual({ title: "The Matrix" });

    const [input, init] = fetchMock.mock.calls[0] as [URL, RequestInit];
    const url = new URL(String(input));
    expect(url.origin).toBe(config.baseUrl);
    expect(url.pathname).toBe("/movies/603");
    expect(url.searchParams.get("extended")).toBe("full");
    expect(init.method).toBe("GET");
    expect(init.redirect).toBe("error");
    expect(init.headers).toMatchObject({
      Accept: "application/json",
      "trakt-api-version": "2",
      "trakt-api-key": "test-trakt-client-id",
      "User-Agent": "CineLogue/1.0",
    });
    expect(init.signal).toBeDefined();
  });

  it.each(["//evil.test/path", "https://evil.test", "/movies/../users", "/movies?x=1", "/movies#fragment", "/movies/%2e%2e"])(
    "rejects unsafe provider path %s before making a network call",
    async (path) => {
      await expect(traktGet(path)).rejects.toMatchObject({
        code: "TRAKT_INVALID_PATH",
      });
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it("maps an upstream 404 to a not-found result", async () => {
    fetchMock.mockResolvedValueOnce(new Response("not found", { status: 404 }));
    await expect(traktGet("/movies/does-not-exist")).resolves.toEqual({ found: false });
  });

  it("maps provider throttling to a safe 503 and preserves Retry-After", async () => {
    fetchMock.mockResolvedValueOnce(new Response("slow down", {
      status: 429,
      headers: { "Retry-After": "30" },
    }));

    await expect(traktGet("/movies/popular")).rejects.toMatchObject({
      statusCode: 503,
      code: "PROVIDER_RATE_LIMITED",
      details: { retryAfter: "30" },
    });
  });

  it.each([401, 403])("does not expose provider authorization details for HTTP %i", async (status) => {
    fetchMock.mockResolvedValueOnce(new Response("private upstream message", { status }));
    await expect(traktGet("/movies/popular")).rejects.toMatchObject({
      statusCode: 502,
      code: "PROVIDER_ERROR",
    });
  });

  it.each([500, 502, 503, 420])("maps upstream HTTP %i to a safe provider error", async (status) => {
    fetchMock.mockResolvedValueOnce(new Response("upstream details", { status }));
    await expect(traktGet("/movies/popular")).rejects.toMatchObject({
      statusCode: 502,
      code: "PROVIDER_ERROR",
    });
  });

  it("maps network failures to a safe unavailable error", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("socket details"));
    await expect(traktGet("/movies/popular")).rejects.toMatchObject({
      statusCode: 502,
      code: "PROVIDER_UNAVAILABLE",
    });
  });

  it("maps request timeouts to HTTP 504", async () => {
    const timeout = new Error("operation timed out");
    timeout.name = "TimeoutError";
    fetchMock.mockRejectedValueOnce(timeout);

    await expect(traktGet("/movies/popular")).rejects.toMatchObject({
      statusCode: 504,
      code: "PROVIDER_TIMEOUT",
    });
  });

  it("rejects a non-JSON provider response", async () => {
    fetchMock.mockResolvedValueOnce(new Response("<html>blocked</html>", {
      status: 200,
      headers: { "content-type": "text/html" },
    }));

    await expect(traktGet("/movies/popular")).rejects.toMatchObject({
      statusCode: 502,
      code: "PROVIDER_BAD_RESPONSE",
    });
  });

  it("rejects malformed JSON from the provider", async () => {
    fetchMock.mockResolvedValueOnce(new Response("{bad json", {
      status: 200,
      headers: { "content-type": "application/json" },
    }));

    await expect(traktGet("/movies/popular")).rejects.toMatchObject({
      statusCode: 502,
      code: "PROVIDER_BAD_RESPONSE",
    });
  });

  it("rejects oversized provider responses based on Content-Length", async () => {
    fetchMock.mockResolvedValueOnce(new Response("{}", {
      status: 200,
      headers: {
        "content-type": "application/json",
        "content-length": "2000001",
      },
    }));

    await expect(traktGet("/movies/popular")).rejects.toMatchObject({
      statusCode: 502,
      code: "PROVIDER_BAD_RESPONSE",
    });
  });
});
