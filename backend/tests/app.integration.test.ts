import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { AppError } from "../src/utils/AppError";

const { mockSearch, mockLookupId, mockMovie, mockShow, mockMovieCredits, mockShowCredits } =
  vi.hoisted(() => ({
    mockSearch: vi.fn(),
    mockLookupId: vi.fn(),
    mockMovie: vi.fn(),
    mockShow: vi.fn(),
    mockMovieCredits: vi.fn(),
    mockShowCredits: vi.fn(),
  }));

// Mock the current Trakt integration boundary. Tests never call the network.
vi.mock("../src/integrations/trakt/trakt.search", () => ({
  traktSearchService: {
    search: mockSearch,
    lookupId: mockLookupId,
  },
}));

vi.mock("../src/integrations/trakt/trakt.details", () => ({
  traktDetailsService: {
    movie: mockMovie,
    show: mockShow,
    movieCredits: mockMovieCredits,
    showCredits: mockShowCredits,
  },
}));

import app from "../src/app";

const traktSearchResult = {
  items: [
    {
      type: "movie",
      score: 8.8,
      item: {
        title: "Inception",
        year: 2010,
        ids: { trakt: 16662, imdb: "tt1375666", tmdb: 27205 },
      },
    },
  ],
  pagination: {
    page: 1,
    limit: 20,
    pageCount: 1,
    itemCount: 1,
  },
};

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("API integration tests", () => {
  describe("GET /health", () => {
    it("returns 200 and the current health response", async () => {
      const response = await request(app).get("/health");

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        success: true,
        status: "healthy",
        service: "cinelogue-api",
      });
      expect(Number.isNaN(Date.parse(response.body.timestamp))).toBe(false);
      expect(response.headers["x-request-id"]).toEqual(expect.any(String));
    });
  });

  describe("GET /ready", () => {
    it("returns the readiness response", async () => {
      const response = await request(app).get("/ready");

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        success: true,
        status: "ready",
        service: "cinelogue-api",
      });
    });
  });

  describe("GET /api/v1/movies/search", () => {
    it("searches Trakt-backed movie data and returns the API response shape", async () => {
      mockSearch.mockResolvedValueOnce(traktSearchResult);

      const response = await request(app)
        .get("/api/v1/movies/search")
        .query({ q: "Inception", type: "movie" });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.results).toHaveLength(1);
      expect(response.body.data.results[0].title).toBe("Inception");
      expect(mockSearch).toHaveBeenCalledWith({
        q: "Inception",
        type: "movie",
        page: 1,
      });
    });

    it("rejects a missing search query", async () => {
      const response = await request(app).get("/api/v1/movies/search");

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe("VALIDATION_ERROR");
      expect(mockSearch).not.toHaveBeenCalled();
    });

    it("rejects a search query that is too short", async () => {
      const response = await request(app)
        .get("/api/v1/movies/search")
        .query({ q: "X" });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe("VALIDATION_ERROR");
      expect(mockSearch).not.toHaveBeenCalled();
    });

    it("rejects an invalid page number", async () => {
      const response = await request(app)
        .get("/api/v1/movies/search")
        .query({ q: "Interstellar", page: 0 });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe("VALIDATION_ERROR");
      expect(mockSearch).not.toHaveBeenCalled();
    });

    it("returns a safe provider error when the Trakt integration reports a missing result", async () => {
      mockSearch.mockResolvedValueOnce({
        items: [],
        pagination: {
          page: 1,
          limit: 20,
          pageCount: null,
          itemCount: null,
        },
      });

      const response = await request(app)
        .get("/api/v1/movies/search")
        .query({ q: "NonexistentFilmXYZ" });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.results).toEqual([]);
      expect(mockSearch).toHaveBeenCalledOnce();
    });

    it("does not expose unexpected provider error details", async () => {
      mockSearch.mockRejectedValueOnce(
        new Error("Private upstream diagnostic"),
      );

      const response = await request(app)
        .get("/api/v1/movies/search")
        .query({ q: "Dune" });

      expect(response.status).toBe(502);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe("PROVIDER_ERROR");
      expect(JSON.stringify(response.body)).not.toContain(
        "Private upstream diagnostic",
      );
    });

    it("preserves a safe provider AppError status and error code", async () => {
      mockSearch.mockRejectedValueOnce(
        new AppError(
          503,
          "PROVIDER_RATE_LIMITED",
          "The movie data service is busy. Please try again shortly.",
        ),
      );

      const response = await request(app)
        .get("/api/v1/movies/search")
        .query({ q: "Dune" });

      expect(response.status).toBe(503);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe("PROVIDER_RATE_LIMITED");
    });
  });

  describe("GET /api/v1/movies/:id", () => {
    it("rejects a malformed external title ID", async () => {
      const response = await request(app).get(
        "/api/v1/movies/not-a-valid-id",
      );

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe("VALIDATION_ERROR");
      expect(mockLookupId).not.toHaveBeenCalled();
      expect(mockMovie).not.toHaveBeenCalled();
      expect(mockShow).not.toHaveBeenCalled();
    });

    it("requires a media type when looking up a numeric TMDb ID", async () => {
      const response = await request(app).get("/api/v1/movies/603");

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe("VALIDATION_ERROR");
      expect(mockLookupId).not.toHaveBeenCalled();
    });

    it("returns 404 when Trakt cannot resolve the requested IMDb ID", async () => {
      mockLookupId.mockResolvedValueOnce({
        items: [],
        pagination: {
          page: 1,
          limit: 20,
          pageCount: null,
          itemCount: null,
        },
      });

      const response = await request(app).get(
        "/api/v1/movies/tt9999999",
      );

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe("TITLE_NOT_FOUND");
      expect(mockLookupId).toHaveBeenCalledWith({
        id: "tt9999999",
        idType: "imdb",
        type: undefined,
      });
      expect(mockMovie).not.toHaveBeenCalled();
    });
  });

  describe("Error handling and routing", () => {
    it("returns 404 for an unknown route", async () => {
      const response = await request(app).get(
        "/this-route-does-not-exist",
      );

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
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
  });
});
