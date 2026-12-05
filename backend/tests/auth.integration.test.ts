import { afterEach, describe, expect, it, vi } from "vitest";
import request from "supertest";

// Keep database access out of these authentication boundary tests.
vi.mock("../src/lib/prisma", () => ({
  getPrismaClient: vi.fn(() => {
    throw new Error("Database must not be reached by unauthenticated requests.");
  }),
}));

import app from "../src/app";

afterEach(() => {
  vi.clearAllMocks();
});

describe("Clerk authentication boundaries", () => {
  it("does not allow an unauthenticated request to read the current profile", async () => {
    const response = await request(app).get("/api/v1/auth/me");

    expect([401, 503]).toContain(response.status);
    expect(response.body.success).toBe(false);
    expect(["UNAUTHORIZED", "AUTH_NOT_CONFIGURED"]).toContain(
      response.body.error.code,
    );
  });

  it("does not allow profile creation without a verified Clerk session", async () => {
    const response = await request(app)
      .post("/api/v1/auth/profile")
      .send({ username: "test_user", displayName: "Test User" });

    expect([401, 503]).toContain(response.status);
    expect(response.body.success).toBe(false);
    expect(["UNAUTHORIZED", "AUTH_NOT_CONFIGURED"]).toContain(
      response.body.error.code,
    );
  });

  it("protects review creation with the same authentication boundary", async () => {
    const response = await request(app)
      .post("/api/v1/reviews/media/00000000-0000-4000-8000-000000000001")
      .send({ text: "A review without a session" });

    expect([401, 503]).toContain(response.status);
    expect(response.body.success).toBe(false);
    expect(["UNAUTHORIZED", "AUTH_NOT_CONFIGURED"]).toContain(
      response.body.error.code,
    );
  });
});
