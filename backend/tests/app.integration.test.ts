import { afterEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import app from "../src/app";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("HTTP application contract", () => {
  it("exposes a healthy liveness endpoint with a request ID", async () => {
    const response = await request(app).get("/health");

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      success: true,
      status: "healthy",
      service: "cinelogue-api",
    });
    expect(Number.isNaN(Date.parse(response.body.timestamp))).toBe(false);
    expect(response.headers["x-request-id"]).toEqual(expect.any(String));
    expect(response.headers["x-powered-by"]).toBeUndefined();
  });

  it("exposes readiness independently from application routes", async () => {
    const response = await request(app).get("/ready");

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      success: true,
      status: "ready",
      service: "cinelogue-api",
    });
  });

  it("returns a consistent JSON 404 for unknown routes", async () => {
    const response = await request(app).get("/this-route-does-not-exist");

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({
      success: false,
      error: { code: expect.any(String), message: expect.any(String) },
    });
  });

  it("rejects malformed JSON without leaking parser internals", async () => {
    const response = await request(app)
      .post("/api/v1/reviews/media/00000000-0000-4000-8000-000000000001")
      .set("Content-Type", "application/json")
      .send("{not-json");

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      success: false,
      error: { code: "INVALID_JSON" },
    });
    expect(JSON.stringify(response.body)).not.toContain("SyntaxError");
  });

  it("adds security headers to public responses", async () => {
    const response = await request(app).get("/health");

    expect(response.headers["x-content-type-options"]).toBe("nosniff");
    expect(response.headers["x-frame-options"]).toBeDefined();
    expect(response.headers["referrer-policy"]).toBeDefined();
  });

  it("does not allow unsupported HTTP methods on health routes", async () => {
    const response = await request(app).post("/health");
    expect(response.status).toBe(404);
  });
});
