
import {
  afterEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import request from "supertest";
import type {
  Request,
  Response,
  NextFunction,
} from "express";
import { AppError } from "../src/utils/AppError";

const mocks = vi.hoisted(() => ({
  fetchMyTasteDnaProfile: vi.fn(),
  fetchMyTasteDnaStats: vi.fn(),
  fetchPublicTasteDnaProfile: vi.fn(),
  updateTasteDnaPrivacy: vi.fn(),
}));

vi.mock("@clerk/express", () => ({
  clerkMiddleware: () => (
    _req: Request,
    _res: Response,
    next: NextFunction,
  ) => next(),
}));

// Simulate the resolved CineLogue identity.
// These tests focus on the API/controller layer, not Clerk token verification.
vi.mock("../src/middleware/clerkAuth", () => ({
  resolveAuthenticatedUser: (
    req: Request,
    res: Response,
    next: NextFunction,
  ) => {
    if (req.headers.authorization === "Bearer test-token") {
      res.locals.authenticatedUserId = "user-uuid-1";
    }

    next();
  },
}));

vi.mock("../src/modules/taste-dna/taste-dna.service", () => ({
  fetchMyTasteDnaProfile: mocks.fetchMyTasteDnaProfile,
  fetchMyTasteDnaStats: mocks.fetchMyTasteDnaStats,
  fetchPublicTasteDnaProfile: mocks.fetchPublicTasteDnaProfile,
  updateTasteDnaPrivacy: mocks.updateTasteDnaPrivacy,
}));

import app from "../src/app";

afterEach(() => {
  vi.resetAllMocks();
});

const profileFixture = {
  profile: {
    userId: "user-uuid-1",
    username: "testuser",
    tasteDnaPublic: true,
  },
  status: "BUILDING_DNA",
  archetype: {
    primary: null,
    secondary: null,
    confidence: "LOW",
    eligibleTitleCount: 0,
    explanation: "Not enough activity yet.",
  },
  ratingPersonality: {
    status: "BUILDING_PROFILE",
    personality: null,
    averageRating: null,
    ratedTitles: 0,
    watchedTitles: 0,
    ratingCoveragePercentage: 0,
    explanation: "Not enough ratings yet.",
  },
  genrePreferences: [],
  statistics: {
    uniqueWatchedTitles: 0,
    moviesWatched: 0,
    seriesWatched: 0,
    totalWatches: 0,
    ratedTitles: 0,
    reviewedTitles: 0,
    activeWatchlistTitles: 0,
    averageRating: null,
    mostEngagedGenre: null,
  },
};

describe("Taste DNA API integration tests", () => {
  describe("GET /api/v1/taste-dna/me", () => {
    it("requires authentication", async () => {
      const response = await request(app).get(
        "/api/v1/taste-dna/me",
      );

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe("UNAUTHORIZED");
      expect(mocks.fetchMyTasteDnaProfile).not.toHaveBeenCalled();
    });

    it("returns the authenticated user's Taste DNA profile", async () => {
      mocks.fetchMyTasteDnaProfile.mockResolvedValueOnce(
        profileFixture,
      );

      const response = await request(app)
        .get("/api/v1/taste-dna/me")
        .set("Authorization", "Bearer test-token");

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.profile.username).toBe("testuser");
      expect(response.body.data.status).toBe("BUILDING_DNA");

      expect(mocks.fetchMyTasteDnaProfile).toHaveBeenCalledWith(
        "user-uuid-1",
      );
    });
  });

  describe("GET /api/v1/taste-dna/me/stats", () => {
    it("requires authentication", async () => {
      const response = await request(app).get(
        "/api/v1/taste-dna/me/stats",
      );

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe("UNAUTHORIZED");
    });

    it("returns the authenticated user's statistics", async () => {
      const stats = profileFixture.statistics;

      mocks.fetchMyTasteDnaStats.mockResolvedValueOnce(stats);

      const response = await request(app)
        .get("/api/v1/taste-dna/me/stats")
        .set("Authorization", "Bearer test-token");

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.uniqueWatchedTitles).toBe(0);

      expect(mocks.fetchMyTasteDnaStats).toHaveBeenCalledWith(
        "user-uuid-1",
      );
    });
  });

  describe("GET /api/v1/taste-dna/users/:username", () => {
    it("returns a public user's Taste DNA profile", async () => {
      mocks.fetchPublicTasteDnaProfile.mockResolvedValueOnce(
        profileFixture,
      );

      const response = await request(app).get(
        "/api/v1/taste-dna/users/testuser",
      );

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.profile.username).toBe("testuser");

      expect(
        mocks.fetchPublicTasteDnaProfile,
      ).toHaveBeenCalledWith("testuser", null);
    });

    it("normalizes the username before calling the service", async () => {
      mocks.fetchPublicTasteDnaProfile.mockResolvedValueOnce(
        profileFixture,
      );

      const response = await request(app).get(
        "/api/v1/taste-dna/users/TestUser",
      );

      expect(response.status).toBe(200);

      expect(
        mocks.fetchPublicTasteDnaProfile,
      ).toHaveBeenCalledWith("testuser", null);
    });

    it("rejects an invalid username", async () => {
      const response = await request(app).get(
        "/api/v1/taste-dna/users/ab",
      );

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe("VALIDATION_ERROR");

      expect(
        mocks.fetchPublicTasteDnaProfile,
      ).not.toHaveBeenCalled();
    });

    it("returns 404 when a profile is unavailable", async () => {
      mocks.fetchPublicTasteDnaProfile.mockRejectedValueOnce(
        new AppError(
          404,
          "TASTE_DNA_NOT_FOUND",
          "Taste DNA profile not found.",
        ),
      );

      const response = await request(app).get(
        "/api/v1/taste-dna/users/privateuser",
      );

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe(
        "TASTE_DNA_NOT_FOUND",
      );
    });
  });

  describe("PATCH /api/v1/taste-dna/me/privacy", () => {
    it("requires authentication", async () => {
      const response = await request(app)
        .patch("/api/v1/taste-dna/me/privacy")
        .send({ tasteDnaPublic: false });

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe("UNAUTHORIZED");
    });

    it("rejects a non-boolean privacy value", async () => {
      const response = await request(app)
        .patch("/api/v1/taste-dna/me/privacy")
        .set("Authorization", "Bearer test-token")
        .send({ tasteDnaPublic: "false" });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe("VALIDATION_ERROR");

      expect(mocks.updateTasteDnaPrivacy).not.toHaveBeenCalled();
    });

    it("updates the authenticated user's privacy setting", async () => {
      mocks.updateTasteDnaPrivacy.mockResolvedValueOnce({
        tasteDnaPublic: false,
      });

      const response = await request(app)
        .patch("/api/v1/taste-dna/me/privacy")
        .set("Authorization", "Bearer test-token")
        .send({ tasteDnaPublic: false });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.tasteDnaPublic).toBe(false);

      expect(mocks.updateTasteDnaPrivacy).toHaveBeenCalledWith(
        "user-uuid-1",
        false,
      );
    });
  });
});
