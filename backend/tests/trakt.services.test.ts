import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { traktGet } = vi.hoisted(() => ({ traktGet: vi.fn() }));
vi.mock("../src/integrations/trakt/trakt.client", () => ({ traktGet }));

import { traktSearchService } from "../src/integrations/trakt/trakt.search";
import { traktDiscoveryService } from "../src/integrations/trakt/trakt.discovery";
import { getTraktGenres } from "../src/integrations/trakt/trakt.genres";
import { traktDetailsService } from "../src/integrations/trakt/trakt.details";

function providerResult(data: unknown, headers: Record<string, string> = {}) {
  return {
    found: true as const,
    response: { data, headers: new Headers(headers) },
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.useRealTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("Trakt search integration", () => {
  it("trims query, normalizes IDs and reads pagination headers", async () => {
    traktGet.mockResolvedValueOnce(providerResult(
      [{ movie: { title: " The Matrix ", year: 1999, ids: { trakt: 123, imdb: "tt0133093", tmdb: 603 } }, score: 0.98 }],
      { "X-Pagination-Page": "2", "X-Pagination-Limit": "10", "X-Pagination-Page-Count": "4", "X-Pagination-Item-Count": "40" },
    ));
    const result = await traktSearchService.search({ query: " matrix ", type: "movie", page: 2, limit: 10 });
    expect(traktGet).toHaveBeenCalledWith("/search/movie", expect.objectContaining({ query: "matrix", page: 2, limit: 10, extended: "images" }));
    expect(result.items[0]).toMatchObject({ type: "movie", item: { title: "The Matrix", ids: { trakt: 123, imdb: "tt0133093" } } });
    expect(result.pagination).toMatchObject({ page: 2, limit: 10, pageCount: 4, itemCount: 40 });
  });
  it("returns an empty page for too-short queries without a network call", async () => {
    const result = await traktSearchService.search({ query: " x " });
    expect(result.items).toEqual([]);
    expect(traktGet).not.toHaveBeenCalled();
  });
  it("combines movie and show searches when type is omitted", async () => {
    traktGet
      .mockResolvedValueOnce(providerResult([{ movie: { title: "Arrival", ids: { tmdb: 1 } } }]))
      .mockResolvedValueOnce(providerResult([{ show: { title: "Dark", ids: { tmdb: 2 } } }]));
    const result = await traktSearchService.search({ query: "arrival" });
    expect(traktGet).toHaveBeenCalledTimes(2);
    expect(result.items.map((item) => item.type)).toEqual(["movie", "show"]);
  });
  it("rejects invalid search pagination and malformed provider payloads safely", async () => {
    await expect(traktSearchService.search({ query: "matrix", page: 0 })).rejects.toMatchObject({ code: "INVALID_PAGE" });
    traktGet.mockResolvedValueOnce(providerResult({ unexpected: true }));
    await expect(traktSearchService.search({ query: "matrix", type: "movie" })).rejects.toMatchObject({ code: "PROVIDER_BAD_RESPONSE" });
  });
  it("looks up IMDb IDs through the dedicated lookup endpoint", async () => {
    traktGet.mockResolvedValueOnce(providerResult([{ movie: { title: "The Matrix", ids: { trakt: 1, imdb: "tt0133093" } } }]));
    const result = await traktSearchService.lookupId({ id: "tt0133093", idType: "imdb", type: "movie" });
    expect(traktGet).toHaveBeenCalledWith("/search/imdb/tt0133093", { type: "movie" });
    expect(result.items[0].item).toMatchObject({ title: "The Matrix" });
  });
  it("rejects malformed external identifiers before requesting Trakt", async () => {
    await expect(traktSearchService.lookupId({ id: "https://evil.test", idType: "tmdb" })).rejects.toMatchObject({ code: "INVALID_TMDB_ID" });
    expect(traktGet).not.toHaveBeenCalled();
  });
});

describe("Trakt discovery integration", () => {
  it("normalizes endpoint, filters and pagination options", async () => {
    traktGet.mockResolvedValueOnce(providerResult(
      [{ movie: { title: "Arrival", ids: { tmdb: 329865 } } }],
      { "X-Pagination-Page": "3", "X-Pagination-Page-Count": "8", "X-Pagination-Item-Count": "80" },
    ));
    const result = await traktDiscoveryService.trendingMovies({ page: 3, limit: 10, languages: "hi", countries: "IN", genres: "drama" });
    expect(traktGet).toHaveBeenCalledWith("/movies/trending", expect.objectContaining({ page: 3, limit: 10, languages: "hi", countries: "IN", genres: "drama", extended: "images" }));
    expect(result.items).toHaveLength(1);
    expect(result.pagination).toMatchObject({ page: 3, pageCount: 8, itemCount: 80 });
  });
  it("returns an empty page for provider not-found", async () => {
    traktGet.mockResolvedValueOnce({ found: false });
    const result = await traktDiscoveryService.popularShows();
    expect(result.items).toEqual([]);
    expect(result.pagination).toMatchObject({ page: 1, limit: 20, pageCount: null, itemCount: null });
  });
  it("rejects malformed discovery lists and invalid item IDs", async () => {
    traktGet.mockResolvedValueOnce(providerResult({ items: [] }));
    await expect(traktDiscoveryService.anticipatedMovies()).rejects.toMatchObject({ code: "PROVIDER_BAD_RESPONSE" });
    traktGet.mockResolvedValueOnce(providerResult([{ movie: { title: "No IDs", ids: {} } }]));
    await expect(traktDiscoveryService.trendingMovies()).rejects.toMatchObject({ code: "PROVIDER_BAD_RESPONSE" });
  });
});

describe("Trakt details integration", () => {
  it("uses movie/show endpoints and requests full image metadata by default", async () => {
    traktGet.mockResolvedValueOnce(providerResult({ title: "Arrival" }));
    await traktDetailsService.movie("123");
    expect(traktGet).toHaveBeenLastCalledWith("/movies/123", { extended: "full,images" });
    traktGet.mockResolvedValueOnce(providerResult({ title: "Dark" }));
    await traktDetailsService.show("dark");
    expect(traktGet).toHaveBeenLastCalledWith("/shows/dark", { extended: "full,images" });
  });
  it.each(["", "../users", "https://evil.test", "id with spaces", "x?y=1"])("rejects unsafe title identifier %j", (id) => {
    expect(() => traktDetailsService.movie(id)).toThrow(expect.objectContaining({ code: "INVALID_TITLE_ID" }));
  });
  it("uses the people endpoint for credits", async () => {
    traktGet.mockResolvedValueOnce(providerResult({ cast: [], crew: {} }));
    await traktDetailsService.movieCredits("123");
    expect(traktGet).toHaveBeenLastCalledWith("/movies/123/people", { extended: "full" });
  });
});

describe("Trakt genre integration", () => {
  it("normalizes, deduplicates and caches provider genres", async () => {
    traktGet.mockResolvedValueOnce(providerResult([
      { name: " Drama ", slug: "drama" }, { name: "Drama duplicate", slug: "drama" },
      { name: "None", slug: "none" }, { name: "Science Fiction", slug: "science-fiction" },
    ]));
    const result = await getTraktGenres("movies");
    expect(result).toEqual([{ name: "Drama", slug: "drama" }, { name: "Science Fiction", slug: "science-fiction" }]);
    await getTraktGenres("movies");
    expect(traktGet).toHaveBeenCalledTimes(1);
  });
  it("rejects malformed genre payloads and provider not-found", async () => {
    traktGet.mockResolvedValueOnce(providerResult([{ name: "Bad", slug: "Not A Slug" }]));
    await expect(getTraktGenres("shows")).rejects.toMatchObject({ code: "PROVIDER_BAD_RESPONSE" });
    traktGet.mockResolvedValueOnce({ found: false });
    await expect(getTraktGenres("shows")).rejects.toMatchObject({ code: "PROVIDER_UNAVAILABLE" });
  });
});
