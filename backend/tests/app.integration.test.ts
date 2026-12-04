import { afterEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { AppError } from "../src/utils/AppError";

const mocks = vi.hoisted(() => ({
  search: vi.fn(),
  lookupId: vi.fn(),
  movie: vi.fn(),
  show: vi.fn(),
  movieCredits: vi.fn(),
  showCredits: vi.fn(),
}));

vi.mock("../src/integrations/trakt/trakt.search", () => ({
  traktSearchService: {
    search: mocks.search,
    lookupId: mocks.lookupId,
  },
}));

vi.mock("../src/integrations/trakt/trakt.details", () => ({
  traktDetailsService: {
    movie: mocks.movie,
    show: mocks.show,
    movieCredits: mocks.movieCredits,
    showCredits: mocks.showCredits,
  },
}));

import app from "../src/app";

afterEach(() => {
  vi.resetAllMocks();
});

const pagination = {
  page: 1,
  limit: 20,
  pageCount: 1,
  itemCount: 1,
};

function searchResult(
  title: string,
  imdb: string,
  tmdb: number,
  trakt: number,
  type: "movie" | "show" = "movie",
) {
  return {
    items: [
      {
        type,
        score: 8.8,
        item: {
          title,
          year: 2020,
          ids: { imdb, tmdb, trakt },
        },
      },
    ],
    pagination,
  };
}

function detailsResult(
  title: string,
  imdb: string,
  tmdb: number,
) {
  return {
    found: true,
    response: {
      data: {
        title,
        year: 2020,
        ids: { imdb, tmdb },
        overview: "A sample movie overview.",
        genres: ["Drama", "Action"],
        runtime: 120,
        rating: 8.5,
      },
    },
  };
}

function creditsResult() {
  return {
    found: true,
    response: {
      data: {
        cast: [],
        crew: {},
      },
    },
  };
}

describe("API integration tests", () => {
  describe("GET /health", () => {
    it("returns 200 and the expected health response", async () => {
      const response = await request(app).get("/health");

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.service).toBe("cinelogue-api");
      expect(response.body.status).toBe("healthy");
      expect(Number.isNaN(Date.parse(response.body.timestamp))).toBe(false);
    });
  });

  describe("GET /api/v1/movies/search", () => {
    it("searches movies and returns the expected response shape", async () => {
      mocks.search.mockResolvedValueOnce(
        searchResult(
          "Inception",
          "tt1375666",
          27205,
          123,
        ),
      );

      const response = await request(app)
        .get("/api/v1/movies/search")
        .query({ q: "Inception" });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.results).toHaveLength(1);
      expect(response.body.data.results[0].title).toBe("Inception");
      expect(response.body.data.results[0].ids.imdb).toBe("tt1375666");

      expect(mocks.search).toHaveBeenCalledWith({
        query: "Inception",
        type: undefined,
        page: 1,
      });
    });

    it("rejects a missing search query", async () => {
      const response = await request(app).get(
        "/api/v1/movies/search",
      );

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe("VALIDATION_ERROR");
      expect(mocks.search).not.toHaveBeenCalled();
    });

    it("rejects a search query that is too short", async () => {
      const response = await request(app)
        .get("/api/v1/movies/search")
        .query({ q: "X" });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe("VALIDATION_ERROR");
      expect(mocks.search).not.toHaveBeenCalled();
    });

    it("rejects an invalid page number", async () => {
      const response = await request(app)
        .get("/api/v1/movies/search")
        .query({ q: "Interstellar", page: 0 });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe("VALIDATION_ERROR");
      expect(mocks.search).not.toHaveBeenCalled();
    });

    it("returns an empty result when Trakt finds no matching titles", async () => {
      mocks.search.mockResolvedValueOnce({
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
      expect(mocks.search).toHaveBeenCalledOnce();
    });
  });

  describe("GET /api/v1/movies/:id", () => {
    it("rejects a malformed movie ID", async () => {
      const response = await request(app).get(
        "/api/v1/movies/not-a-valid-id",
      );

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe("VALIDATION_ERROR");
      expect(mocks.lookupId).not.toHaveBeenCalled();
    });

    it("requires type when looking up a numeric TMDb ID", async () => {
      const response = await request(app).get(
        "/api/v1/movies/603",
      );

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe("VALIDATION_ERROR");
      expect(mocks.lookupId).not.toHaveBeenCalled();
    });

    it("returns movie details for a valid IMDb ID", async () => {
      mocks.lookupId.mockResolvedValueOnce(
        searchResult(
          "Interstellar",
          "tt0816692",
          157336,
          12345,
        ),
      );

      mocks.movie.mockResolvedValueOnce(
        detailsResult("Interstellar", "tt0816692", 157336),
      );

      mocks.movieCredits.mockResolvedValueOnce(creditsResult());

      const response = await request(app).get(
        "/api/v1/movies/tt0816692",
      );

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.title).toBe("Interstellar");
      expect(response.body.data.ids.imdb).toBe("tt0816692");

      expect(mocks.lookupId).toHaveBeenCalledWith({
        id: "tt0816692",
        idType: "imdb",
        type: undefined,
      });

      expect(mocks.movie).toHaveBeenCalledWith("12345");
      expect(mocks.movieCredits).toHaveBeenCalledWith("12345");
    });

    it("passes the requested type and numeric ID string to Trakt", async () => {
      mocks.lookupId.mockResolvedValueOnce(
        searchResult(
          "The Dark Knight",
          "tt0468569",
          155,
          67890,
        ),
      );

      mocks.movie.mockResolvedValueOnce(
        detailsResult("The Dark Knight", "tt0468569", 155),
      );

      mocks.movieCredits.mockResolvedValueOnce(creditsResult());

      const response = await request(app)
        .get("/api/v1/movies/155")
        .query({ type: "movie" });

      expect(response.status).toBe(200);
      expect(response.body.data.title).toBe("The Dark Knight");

      expect(mocks.lookupId).toHaveBeenCalledWith({
        id: "155",
        idType: "tmdb",
        type: "movie",
      });

      expect(mocks.movie).toHaveBeenCalledWith("67890");
    });

    it("returns 404 when Trakt cannot resolve a movie ID", async () => {
      mocks.lookupId.mockResolvedValueOnce({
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

    it("does not expose unexpected provider error details", async () => {
      mocks.search.mockRejectedValueOnce(
        new Error("Private upstream diagnostic"),
      );

      const response = await request(app)
        .get("/api/v1/movies/search")
        .query({ q: "Dune" });

      expect(response.status).toBe(502);
      expect(response.body.success).toBe(false);
      expect(JSON.stringify(response.body)).not.toContain(
        "Private upstream diagnostic",
      );
    });

    it("preserves a safe AppError status and error code", async () => {
      mocks.search.mockRejectedValueOnce(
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
      expect(JSON.stringify(response.body)).not.toContain(
        "Private upstream diagnostic",
      );
    });
  });
});