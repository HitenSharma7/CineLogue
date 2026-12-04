
import { describe, expect, it } from "vitest";
import {
  mapSearchResponse,
  mapDetailsResponse,
} from "../src/modules/movies/movies.mapper";

const validMovie = {
  ids: {
    imdb: "tt0133093",
    tmdb: 603,
    trakt: 12345,
  },
  title: "The Matrix",
  year: 1999,
  images: {
    poster: ["https://example.com/matrix.jpg"],
    fanart: ["https://example.com/matrix-backdrop.jpg"],
  },
};

const validShow = {
  ids: {
    imdb: "tt0903747",
    tmdb: 1396,
    trakt: 54321,
  },
  title: "Breaking Bad",
  year: 2008,
  images: {
    poster: ["https://example.com/breaking-bad.jpg"],
  },
};

const requested = {
  imdb: "tt0133093",
  tmdb: 603,
  type: "movie" as const,
};

const providerError = {
  statusCode: 502,
  code: "PROVIDER_BAD_RESPONSE",
};

describe("mapSearchResponse", () => {
  it("maps a valid Trakt movie search response", () => {
    const result = mapSearchResponse({
      results: [
        {
          type: "movie",
          score: 8.7,
          movie: validMovie,
        },
      ],
      page: 1,
      pages: 10,
      total: 100,
    });

    expect(result.results).toHaveLength(1);
    expect(result.results[0]).toMatchObject({
      title: "The Matrix",
      year: 1999,
      type: "movie",
      poster: "https://example.com/matrix.jpg",
      score: 8.7,
      ids: {
        imdb: "tt0133093",
        tmdb: 603,
      },
    });

    expect(result.pagination).toEqual({
      page: 1,
      pages: 10,
      total: 100,
    });
  });

  it("maps a valid Trakt show search response", () => {
    const result = mapSearchResponse({
      results: [
        {
          type: "show",
          score: 9.2,
          show: validShow,
        },
      ],
    });

    expect(result.results).toHaveLength(1);
    expect(result.results[0]).toMatchObject({
      title: "Breaking Bad",
      year: 2008,
      type: "show",
      poster: "https://example.com/breaking-bad.jpg",
      score: 9.2,
      ids: {
        imdb: "tt0903747",
        tmdb: 1396,
      },
    });
  });

  it("returns an empty result list with default pagination", () => {
    const result = mapSearchResponse({
      results: [],
    });

    expect(result.results).toEqual([]);
    expect(result.pagination).toEqual({
      page: 1,
      pages: 0,
      total: 0,
    });
  });

  it.each([null, "invalid", 123, {}])(
    "rejects an invalid top-level response: %s",
    (raw) => {
      expect(() => mapSearchResponse(raw)).toThrow(
        expect.objectContaining(providerError),
      );
    },
  );

  it.each([null, undefined, {}, "invalid", 123])(
    "rejects a response without a results array: %s",
    (results) => {
      expect(() =>
        mapSearchResponse({ results }),
      ).toThrow(expect.objectContaining(providerError));
    },
  );

  it("rejects a search response exceeding the maximum item count", () => {
    const results = Array.from({ length: 501 }, () => ({
      type: "movie",
      score: 8,
      movie: validMovie,
    }));

    expect(() =>
      mapSearchResponse({ results }),
    ).toThrow(expect.objectContaining(providerError));
  });

  it("accepts a valid TMDB ID when the IMDb ID is invalid", () => {
    const result = mapSearchResponse({
      results: [
        {
          type: "movie",
          score: 7.5,
          movie: {
            ids: {
              imdb: "invalid",
              tmdb: 603,
            },
            title: "Example Movie",
          },
        },
      ],
    });

    expect(result.results).toHaveLength(1);
    expect(result.results[0].ids.imdb).toBeNull();
    expect(result.results[0].ids.tmdb).toBe(603);
  });

  it("normalizes an invalid poster URL to null", () => {
    const result = mapSearchResponse({
      results: [
        {
          type: "movie",
          score: 7.5,
          movie: {
            ids: { tmdb: 603 },
            title: "Example Movie",
            images: {
              poster: ["javascript:alert(1)"],
            },
          },
        },
      ],
    });

    expect(result.results[0].poster).toBeNull();
  });

  it("normalizes an out-of-range search score to null", () => {
    const result = mapSearchResponse({
      results: [
        {
          type: "movie",
          score: 100,
          movie: {
            ids: { tmdb: 603 },
            title: "Example Movie",
          },
        },
      ],
    });

    expect(result.results[0].score).toBeNull();
  });

  it("normalizes an impossible year to null", () => {
    const result = mapSearchResponse({
      results: [
        {
          type: "movie",
          score: 7,
          movie: {
            ids: { tmdb: 603 },
            title: "Example Movie",
            year: 2500,
          },
        },
      ],
    });

    expect(result.results[0].year).toBeNull();
  });

  it("skips malformed items when valid items also exist", () => {
    const result = mapSearchResponse({
      results: [
        null,
        { type: "movie", movie: { title: "Missing IDs" } },
        {
          type: "movie",
          score: 8,
          movie: validMovie,
        },
      ],
    });

    expect(result.results).toHaveLength(1);
    expect(result.results[0].title).toBe("The Matrix");
  });

  it("rejects a response when every search item is unusable", () => {
    expect(() =>
      mapSearchResponse({
        results: [
          null,
          {
            type: "movie",
            movie: { title: "Missing IDs" },
          },
        ],
      }),
    ).toThrow(expect.objectContaining(providerError));
  });

  it("normalizes invalid pagination values to safe defaults", () => {
    const result = mapSearchResponse({
      results: [],
      page: 0,
      pages: -1,
      total: "invalid",
    });

    expect(result.pagination).toEqual({
      page: 1,
      pages: 0,
      total: 0,
    });
  });

  it("supports the items response wrapper", () => {
    const result = mapSearchResponse({
      items: [
        {
          type: "movie",
          score: 8,
          movie: validMovie,
        },
      ],
    });

    expect(result.results).toHaveLength(1);
    expect(result.results[0].title).toBe("The Matrix");
  });

  it("supports the direct results array response", () => {
    const result = mapSearchResponse([
      {
        type: "movie",
        score: 8,
        movie: validMovie,
      },
    ]);

    expect(result.results).toHaveLength(1);
    expect(result.results[0].title).toBe("The Matrix");
  });

  it("does not accept a Trakt-only ID as a usable summary ID", () => {
    expect(() =>
      mapSearchResponse({
        results: [
          {
            type: "movie",
            score: 8,
            movie: {
              ids: { trakt: 12345 },
              title: "Example Movie",
            },
          },
        ],
      }),
    ).toThrow(expect.objectContaining(providerError));
  });

  it("preserves Unicode and multilingual titles", () => {
    const result = mapSearchResponse({
      results: [
        {
          type: "movie",
          score: 8,
          movie: {
            ids: { tmdb: 603 },
            title: "ਦਿਲਜੀਤ — धुरंधर",
          },
        },
      ],
    });

    expect(result.results[0].title).toBe("ਦਿਲਜੀਤ — धुरंधर");
  });
});

describe("mapDetailsResponse", () => {
  it("maps valid Trakt movie details", () => {
    const result = mapDetailsResponse(
      {
        ids: {
          imdb: "tt0133093",
          tmdb: 603,
          trakt: 12345,
        },
        title: "The Matrix",
        year: 1999,
        overview: "A science-fiction film.",
        images: {
          poster: ["https://example.com/matrix.jpg"],
          fanart: ["https://example.com/matrix-backdrop.jpg"],
        },
        genres: ["Action", "Science Fiction"],
        runtime: 136,
        released: "1999-03-31",
        rating: 8.7,
      },
      requested,
    );

    expect(result).toMatchObject({
      title: "The Matrix",
      year: 1999,
      type: "movie",
      poster: "https://example.com/matrix.jpg",
      backdrop: "https://example.com/matrix-backdrop.jpg",
      plot: "A science-fiction film.",
      runtime: 136,
      releaseDate: "1999-03-31",
      rating: 8.7,
      ids: {
        imdb: "tt0133093",
        tmdb: 603,
      },
    });
  });

  it("uses the requested IDs when provider IDs are missing", () => {
    const result = mapDetailsResponse(
      {
        title: "The Matrix",
      },
      requested,
    );

    expect(result.ids.imdb).toBe("tt0133093");
    expect(result.ids.tmdb).toBe(603);
  });

  it("prefers valid provider IDs over requested IDs", () => {
    const result = mapDetailsResponse(
      {
        ids: {
          imdb: "tt7654321",
          tmdb: 999,
        },
        title: "Example Movie",
      },
      requested,
    );

    expect(result.ids.imdb).toBe("tt7654321");
    expect(result.ids.tmdb).toBe(999);
  });

  it("uses the requested media type", () => {
    const result = mapDetailsResponse(
      {
        title: "The Matrix",
      },
      requested,
    );

    expect(result.type).toBe("movie");
  });

  it("normalizes an invalid poster URL to null", () => {
    const result = mapDetailsResponse(
      {
        title: "Example Movie",
        images: {
          poster: ["javascript:alert(1)"],
        },
      },
      requested,
    );

    expect(result.poster).toBeNull();
  });

  it("normalizes an invalid backdrop URL to null", () => {
    const result = mapDetailsResponse(
      {
        title: "Example Movie",
        images: {
          fanart: ["javascript:alert(1)"],
        },
      },
      requested,
    );

    expect(result.backdrop).toBeNull();
  });

  it("normalizes an impossible year to null", () => {
    const result = mapDetailsResponse(
      {
        title: "Example Movie",
        year: 2500,
      },
      requested,
    );

    expect(result.year).toBeNull();
  });

  it("normalizes invalid optional detail fields", () => {
    const result = mapDetailsResponse(
      {
        title: "Example Movie",
        year: 2500,
        overview: "   ",
        images: {
          poster: ["javascript:alert(1)"],
        },
        rating: 100,
      },
      requested,
    );

    expect(result.year).toBeNull();
    expect(result.poster).toBeNull();
    expect(result.plot).toBeNull();
    expect(result.rating).toBeNull();
  });

  it.each([
    null,
    undefined,
    [],
    "invalid",
    123,
  ])("rejects an invalid details response: %s", (raw) => {
    expect(() =>
      mapDetailsResponse(raw, requested),
    ).toThrow(expect.objectContaining(providerError));
  });

  it.each([
    {},
    { title: "" },
    { title: "   " },
    { title: null },
    { title: 123 },
  ])("rejects details without a usable title: %o", (raw) => {
    expect(() =>
      mapDetailsResponse(raw, requested),
    ).toThrow(expect.objectContaining(providerError));
  });

  it.each([
    {},
    { imdb: "invalid" },
    { imdb: "tt1234567", tmdb: -1 },
    { imdb: "tt1234567", tmdb: 1.5 },
    {
      imdb: "tt1234567",
      tmdb: Number.MAX_SAFE_INTEGER + 1,
    },
  ])("rejects invalid requested IDs: %o", (ids) => {
    expect(() =>
      mapDetailsResponse(
        { title: "Example Movie" },
        ids,
      ),
    ).toThrow(
      expect.objectContaining({
        statusCode: 400,
        code: "INVALID_REQUESTED_IDS",
      }),
    );
  });
});
