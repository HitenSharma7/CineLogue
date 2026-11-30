import { describe, expect, it } from "vitest";
import request from "supertest";
import app from "../src/app";

describe("API integration tests", () => {
  it("returns a healthy status", async () => {
    const response = await request(app).get("/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      message: "Movie App backend is running!",
    });
  });

  it("returns an explicit pending response for movie search", async () => {
    const response = await request(app)
      .get("/api/v1/movies/search")
      .query({ q: "Inception" });

    expect(response.status).toBe(503);
    expect(response.body).toEqual({
      success: false,
      error: {
        code: "CATALOGUE_PROVIDER_PENDING",
        message: "Catalogue provider integration is pending.",
      },
    });
  });

  it("validates search input before reporting provider availability", async () => {
    const response = await request(app)
      .get("/api/v1/movies/search")
      .query({ q: "X" });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects a missing search query", async () => {
    const response = await request(app).get("/api/v1/movies/search");

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects an invalid search page", async () => {
    const response = await request(app)
      .get("/api/v1/movies/search")
      .query({ q: "Interstellar", page: 0 });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("returns an explicit pending response for title details", async () => {
    const response = await request(app).get(
      "/api/v1/movies/tt0816692",
    );

    expect(response.status).toBe(503);
    expect(response.body.error).toEqual({
      code: "CATALOGUE_PROVIDER_PENDING",
      message: "Catalogue provider integration is pending.",
    });
  });

  it("requires a type for numeric title IDs", async () => {
    const response = await request(app).get("/api/v1/movies/603");

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("rejects malformed title IDs", async () => {
    const response = await request(app).get(
      "/api/v1/movies/not-a-valid-id",
    );

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("returns 404 for an unknown route", async () => {
    const response = await request(app).get("/this-route-does-not-exist");

    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
  });
});
