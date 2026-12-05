import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import app from "../src/app";

const { fetchMock } = vi.hoisted(() => ({ fetchMock: vi.fn() }));
vi.stubGlobal("fetch", fetchMock);

import { getCachedTraktImage, toCachedTraktImageUrl } from "../src/modules/images/trakt-image-cache";

const validUrl = "https://walter-r2.trakt.tv/images/movies/000/001/234/posters/medium.jpg";
const imageBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);

function imageResponse(contentType = "image/jpeg", body: BodyInit = imageBytes, headers: Record<string, string> = {}) {
  return new Response(body, { status: 200, headers: { "content-type": contentType, ...headers } });
}

beforeEach(() => {
  fetchMock.mockReset();
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("Trakt image URL safety", () => {
  it("accepts only HTTPS Trakt image hosts and image paths", () => {
    expect(toCachedTraktImageUrl(validUrl)).toContain("/api/v1/images/trakt?url=");
    for (const url of [
      "http://walter-r2.trakt.tv/images/a.jpg",
      "https://evil.test/images/a.jpg",
      "https://trakt.tv/images/a.jpg",
      "https://walter-r2.trakt.tv/not-images/a.jpg",
      "https://user:pass@walter-r2.trakt.tv/images/a.jpg",
      "https://walter-r2.trakt.tv:8443/images/a.jpg",
      "https://walter-r2.trakt.tv/images/a.jpg?redirect=1",
    ]) {
      expect(() => toCachedTraktImageUrl(url)).toThrow();
    }
  });
});

describe("Trakt image cache", () => {
  it("fetches once and serves subsequent requests from cache", async () => {
    fetchMock.mockResolvedValueOnce(imageResponse());
    const first = await getCachedTraktImage(validUrl);
    const second = await getCachedTraktImage(validUrl);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(first.contentType).toBe("image/jpeg");
    expect(Buffer.from(second.body)).toEqual(Buffer.from(imageBytes));
  });
  it("coalesces concurrent requests for the same image", async () => {
    let resolveFetch!: (value: Response) => void;
    fetchMock.mockImplementationOnce(() => new Promise<Response>((resolve) => { resolveFetch = resolve; }));
    const a = getCachedTraktImage(validUrl);
    const b = getCachedTraktImage(validUrl);
    resolveFetch(imageResponse());
    await expect(Promise.all([a, b])).resolves.toHaveLength(2);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
  it.each(["text/html", "image/gif", "application/octet-stream"])("rejects unsupported content type %s", async (contentType) => {
    fetchMock.mockResolvedValueOnce(imageResponse(contentType));
    await expect(getCachedTraktImage(validUrl)).rejects.toMatchObject({ code: "INVALID_IMAGE_RESPONSE" });
  });
  it("rejects upstream failures and oversized payloads", async () => {
    fetchMock.mockResolvedValueOnce(new Response("no", { status: 503 }));
    await expect(getCachedTraktImage(validUrl)).rejects.toMatchObject({ code: "IMAGE_PROVIDER_ERROR" });
    fetchMock.mockResolvedValueOnce(imageResponse("image/jpeg", imageBytes, { "content-length": "9000000" }));
    await expect(getCachedTraktImage(validUrl)).rejects.toMatchObject({ code: "IMAGE_TOO_LARGE" });
  });
});

describe("Images HTTP route", () => {
  it("rejects malformed and non-Trakt URLs", async () => {
    const bad = await request(app).get("/api/v1/images/trakt").query({ url: "not-a-url" });
    expect(bad.status).toBe(400);
    expect(bad.body.error.code).toBe("INVALID_IMAGE_URL");
    const unsafe = await request(app).get("/api/v1/images/trakt").query({ url: "https://evil.test/images/a.jpg" });
    expect(unsafe.status).toBe(400);
  });
  it("returns cached image bytes with safe cache headers", async () => {
    fetchMock.mockResolvedValueOnce(imageResponse());
    const response = await request(app).get("/api/v1/images/trakt").query({ url: validUrl });
    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toContain("image/jpeg");
    expect(response.headers["x-content-type-options"]).toBe("nosniff");
    expect(response.headers["cache-control"]).toContain("max-age=604800");
    expect(Buffer.from(response.body)).toEqual(Buffer.from(imageBytes));
  });
});
