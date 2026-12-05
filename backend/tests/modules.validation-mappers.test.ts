import { describe, expect, it } from "vitest";
import {
  searchQuerySchema, titleIdParamsSchema, discoveryQuerySchema, genreParamsSchema,
} from "../src/modules/movies/movies.validation";
import {
  createReviewBodySchema, updateReviewBodySchema, mediaResolveQuerySchema,
  mediaResolveBodySchema, mediaReviewsQuerySchema,
} from "../src/modules/reviews/reviews.validation";
import {
  usernameParamsSchema, searchQuerySchema as userSearchSchema, updateProfileSchema,
} from "../src/modules/users/users.validation";
import {
  userIdParamsSchema, searchQuerySchema as socialSearchSchema,
} from "../src/modules/social/social.validation";
import {
  normalizeGenreName, normalizeGenres, genreToSlug, toCatalogueGenres,
} from "../src/modules/movies/genres/genre.normalizer";
import { mapSearchResponse, mapDiscoveryResponse, mapDetailsResponse, mapCreditsResponse } from "../src/modules/movies/movies.mapper";
import { mapReview } from "../src/modules/reviews/reviews.mapper";
import { mapUserProfile } from "../src/modules/users/users.mapper";
import { mapRelationship } from "../src/modules/social/social.mapper";

const uuid = "00000000-0000-4000-8000-000000000001";

describe("Movies request validation", () => {
  it("trims search input and applies defaults", () => {
    expect(searchQuerySchema.parse({ q: "  matrix  " })).toEqual({ q: "matrix", page: 1 });
  });
  it.each(["x", "", "a".repeat(101)])("rejects invalid search query %j", (q) => {
    expect(searchQuerySchema.safeParse({ q }).success).toBe(false);
  });
  it("accepts IMDb and positive numeric IDs only", () => {
    expect(titleIdParamsSchema.safeParse({ id: "tt0133093" }).success).toBe(true);
    expect(titleIdParamsSchema.safeParse({ id: "603" }).success).toBe(true);
    for (const id of ["0", "-1", "tt123", "https://example.com", "9007199254740992"]) {
      expect(titleIdParamsSchema.safeParse({ id }).success).toBe(false);
    }
  });
  it("enforces discovery type, pagination and country/language codes", () => {
    expect(discoveryQuerySchema.parse({ type: "movie" })).toMatchObject({ type: "movie", page: 1, limit: 20 });
    expect(discoveryQuerySchema.safeParse({ type: "movie", countries: "IND" }).success).toBe(false);
    expect(discoveryQuerySchema.safeParse({ type: "other" }).success).toBe(false);
    expect(genreParamsSchema.safeParse({ slug: "science-fiction" }).success).toBe(true);
    expect(genreParamsSchema.safeParse({ slug: "Science Fiction" }).success).toBe(false);
  });
});

describe("Reviews request validation", () => {
  it("requires non-empty bounded review text and an integer rating from 1 to 5", () => {
    expect(createReviewBodySchema.safeParse({ text: "  Great film  ", rating: 5 }).success).toBe(true);
    for (const input of [{ text: " ", rating: 5 }, { text: "ok", rating: 0 }, { text: "ok", rating: 5.5 }, { text: "ok", rating: 6 }, { text: "ok", rating: 3, userId: uuid }]) {
      expect(createReviewBodySchema.safeParse(input).success).toBe(false);
    }
  });
  it("rejects empty updates and unknown fields", () => {
    expect(updateReviewBodySchema.safeParse({ text: "Updated" }).success).toBe(true);
    expect(updateReviewBodySchema.safeParse({ text: " " }).success).toBe(false);
    expect(updateReviewBodySchema.safeParse({ text: "Updated", rating: 4 }).success).toBe(false);
  });
  it("requires an external media identifier and applies list defaults", () => {
    expect(mediaResolveQuerySchema.safeParse({}).success).toBe(false);
    expect(mediaResolveQuerySchema.safeParse({ imdb: "tt0133093" }).success).toBe(true);
    expect(mediaResolveBodySchema.safeParse({ title: "Matrix", type: "movie", tmdb: 603 }).success).toBe(true);
    expect(mediaReviewsQuerySchema.parse({})).toEqual({ page: 1, limit: 10, sort: "latest" });
  });
});

describe("Users and social validation", () => {
  it("normalizes usernames and rejects unsafe characters", () => {
    expect(usernameParamsSchema.parse({ username: "  Hiten_01 " }).username).toBe("hiten_01");
    expect(usernameParamsSchema.safeParse({ username: "ab" }).success).toBe(false);
    expect(usernameParamsSchema.safeParse({ username: "bad/name" }).success).toBe(false);
  });
  it("requires at least one allowed profile update field", () => {
    expect(updateProfileSchema.safeParse({}).success).toBe(false);
    expect(updateProfileSchema.safeParse({ bio: null }).success).toBe(true);
    expect(updateProfileSchema.safeParse({ displayName: "A" }).success).toBe(false);
    expect(updateProfileSchema.safeParse({ isAdmin: true }).success).toBe(false);
  });
  it("validates search length and UUID route parameters", () => {
    expect(userSearchSchema.safeParse({ q: "hi" }).success).toBe(true);
    expect(socialSearchSchema.safeParse({ q: "x" }).success).toBe(false);
    expect(userIdParamsSchema.safeParse({ userId: uuid }).success).toBe(true);
    expect(userIdParamsSchema.safeParse({ userId: "not-a-uuid" }).success).toBe(false);
  });
});

describe("Genre normalization", () => {
  it("normalizes aliases, whitespace and case", () => {
    expect(normalizeGenreName("  SCI-FI  ")).toBe("science fiction");
    expect(normalizeGenreName("Rom-Com")).toBe("romance");
    expect(normalizeGenres(["Drama", " drama ", "Sci-Fi", "Science Fiction", ""])).toEqual(["drama", "science fiction", ""]);
  });
  it("creates stable slugs and deduplicated catalogue records", () => {
    expect(genreToSlug("Science Fiction")).toBe("science-fiction");
    expect(toCatalogueGenres(["Sci-Fi", "Science Fiction", "Action"])).toEqual([
      { name: "Science Fiction", slug: "science-fiction" },
      { name: "Action", slug: "action" },
    ]);
  });
});

describe("Public DTO mappers", () => {
  it("maps search results and pagination while skipping unusable entries", () => {
    const result = mapSearchResponse({
      results: [
        { type: "movie", score: 0.9, movie: { title: "The Matrix", year: 1999, ids: { imdb: "tt0133093", tmdb: 603, trakt: 123 } } },
        { type: "show", show: { title: "Dark", year: 2017, ids: { tmdb: 70523 } } },
      ],
      pagination: { page: 2, pageCount: 4, itemCount: 40 },
    });
    expect(result.results).toHaveLength(2);
    expect(result.results[0]).toMatchObject({ title: "The Matrix", type: "movie", ids: { imdb: "tt0133093", tmdb: 603 } });
    expect(result.pagination).toEqual({ page: 2, pages: 4, total: 40 });
  });
  it("maps discovery results and rejects an invalid response shape", () => {
    expect(mapDiscoveryResponse([{ title: "Arrival", ids: { tmdb: 329865 } }], "movie").results[0]).toMatchObject({ title: "Arrival", type: "movie" });
    expect(() => mapDiscoveryResponse({ items: [] }, "movie")).toThrow();
  });
  it("maps details safely and rejects invalid requested IDs", () => {
    const result = mapDetailsResponse({ title: "Arrival", year: 2016, ids: { tmdb: 329865 }, overview: "A linguist arrives.", rating: 7.9, genres: ["Drama"] }, { tmdb: 329865 }, "movie");
    expect(result).toMatchObject({ title: "Arrival", year: 2016, rating: 7.9, type: "movie", ids: { tmdb: 329865 } });
    expect(() => mapDetailsResponse({ title: "Arrival" }, {}, "movie")).toThrow();
  });
  it("maps credits and deduplicates people while separating guest actors", () => {
    const result = mapCreditsResponse({
      cast: [
        { person: { name: "Actor One", ids: { tmdb: 1 } }, characters: ["Lead"] },
        { person: { name: "Guest One", ids: { tmdb: 2 } }, character: "Guest Star" },
      ],
      crew: { Directing: [{ person: { name: "Director", ids: { tmdb: 3 } }, jobs: ["Director"] }] },
    });
    expect(result.directors.map((p) => p.name)).toEqual(["Director"]);
    expect(result.actors.map((p) => p.name)).toEqual(["Actor One"]);
    expect(result.guests.map((p) => p.name)).toEqual(["Guest One"]);
    expect(result.counts.total_count).toBe(3);
  });
  it("maps reviews to ISO dates and exposes no private author fields", () => {
    const dto = mapReview({
      id: uuid, mediaItemId: uuid, userId: uuid, text: "Great", rating: 5,
      createdAt: new Date("2026-01-01T00:00:00Z"), updatedAt: "2026-01-02T00:00:00Z",
      author: { id: uuid, username: "hiten", displayName: "Hiten" }, likeCount: 2, likedByMe: true,
    });
    expect(dto).toMatchObject({ text: "Great", rating: 5, likeCount: 2, likedByMe: true, createdAt: "2026-01-01T00:00:00.000Z" });
    expect(dto.author).not.toHaveProperty("email");
    expect(() => mapReview({ id: uuid, mediaItemId: uuid, userId: uuid, text: "x", rating: null, createdAt: "invalid", updatedAt: new Date(), author: { id: uuid, username: "u", displayName: "U" }, likeCount: 0, likedByMe: false })).toThrow("Invalid review date");
  });
  it("maps user profiles without internal fields", () => {
    const dto = mapUserProfile({ id: uuid, username: "hiten", displayName: "Hiten", avatarUrl: null, bio: null, createdAt: new Date("2026-01-01Z"), updatedAt: new Date("2026-01-02Z") });
    expect(dto).toMatchObject({ id: uuid, username: "hiten", avatarUrl: null, bio: null });
    expect(dto).not.toHaveProperty("clerkId");
  });
  it.each([
    [null, "NONE"], [{ id: uuid, status: "PENDING", requestedById: uuid }, "OUTGOING_PENDING"],
    [{ id: uuid, status: "PENDING", requestedById: "other" }, "INCOMING_PENDING"],
    [{ id: uuid, status: "ACCEPTED", requestedById: uuid }, "FRIENDS"],
    [{ id: uuid, status: "REJECTED", requestedById: uuid }, "REJECTED"],
  ] as const)("maps relationship state", (record, expected) => {
    expect(mapRelationship(record as never, uuid).status).toBe(expected);
  });
});
