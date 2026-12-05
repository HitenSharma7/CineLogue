import { describe, expect, it, vi } from "vitest";

const { searchCatalogueCandidates, fetchCatalogueTitle } = vi.hoisted(() => ({
  searchCatalogueCandidates: vi.fn(),
  fetchCatalogueTitle: vi.fn(),
}));

vi.mock("../src/modules/movies/catalogues/catalogue.provider", () => ({
  searchCatalogueCandidates,
  fetchCatalogueTitle,
}));

import { syncCatalogue } from "../src/modules/movies/catalogues/catalogue.service";
import type { CatalogueRepository, CatalogueSyncOptions, CatalogueTitle } from "../src/modules/movies/catalogues/catalogue.types";

const title: CatalogueTitle = {
  ids: { imdb: "tt0133093", tmdb: 603, mdblist: null },
  title: "The Matrix", year: 1999, type: "movie", poster: null, score: 0.9, plot: "A film",
  genres: [{ name: "Action", slug: "action" }],
};

function repository(overrides: Partial<CatalogueRepository> = {}) {
  return {
    upsertTitleWithGenres: vi.fn().mockResolvedValue(undefined),
    getCheckpoint: vi.fn().mockResolvedValue(null),
    saveCheckpoint: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}
const options: CatalogueSyncOptions = {
  query: "  Matrix ", type: "movie", maxPagesPerRun: 2, requestDelayMs: 0,
  concurrency: 2, maxRetries: 0, retryBaseDelayMs: 0,
};

describe("Catalogue synchronization", () => {
  it("validates bounds before reading a checkpoint", async () => {
    const repo = repository();
    await expect(syncCatalogue(repo, { ...options, query: "x" })).rejects.toThrow("2–100 characters");
    await expect(syncCatalogue(repo, { ...options, concurrency: 11 })).rejects.toThrow("concurrency must be between 1 and 10");
    expect(repo.getCheckpoint).not.toHaveBeenCalled();
  });
  it("does not repeat a completed checkpoint", async () => {
    const repo = repository({ getCheckpoint: vi.fn().mockResolvedValue({ query: "matrix", type: "movie", nextPage: 4, completed: true }) });
    const result = await syncCatalogue(repo, options);
    expect(result).toMatchObject({ pagesProcessed: 0, titlesDiscovered: 0, titlesSaved: 0, completed: true });
    expect(searchCatalogueCandidates).not.toHaveBeenCalled();
  });
  it("trims query, saves deduplicated titles and checkpoints only after the page succeeds", async () => {
    searchCatalogueCandidates.mockResolvedValueOnce({
      results: [
        { ...title, ids: { imdb: "tt0133093", tmdb: 603, mdblist: null } },
        { ...title, ids: { imdb: "tt0133093", tmdb: 603, mdblist: null } },
        { ...title, ids: { imdb: null, tmdb: null, mdblist: null } },
      ],
      pagination: { page: 1, pages: 1, total: 3 },
    });
    fetchCatalogueTitle.mockResolvedValue(title);
    const repo = repository();
    const result = await syncCatalogue(repo, options);
    expect(searchCatalogueCandidates).toHaveBeenCalledWith({ q: "Matrix", page: 1, type: "movie" });
    expect(repo.upsertTitleWithGenres).toHaveBeenCalledTimes(1);
    expect(repo.saveCheckpoint).toHaveBeenCalledWith("trakt:movie:matrix", {
      query: "Matrix", type: "movie", nextPage: 1, completed: true,
    });
    expect(result).toMatchObject({ pagesProcessed: 1, titlesDiscovered: 3, titlesSaved: 1, titlesSkipped: 2, nextPage: null, completed: true });
  });
  it("does not checkpoint a page when a title write fails", async () => {
    searchCatalogueCandidates.mockResolvedValueOnce({
      results: [{ ...title, ids: { imdb: "tt0133093", tmdb: 603, mdblist: null } }],
      pagination: { page: 1, pages: 1, total: 1 },
    });
    fetchCatalogueTitle.mockResolvedValue(title);
    const repo = repository({ upsertTitleWithGenres: vi.fn().mockRejectedValue(new Error("database unavailable")) });
    await expect(syncCatalogue(repo, options)).rejects.toThrow("database unavailable");
    expect(repo.saveCheckpoint).not.toHaveBeenCalled();
  });
  it("resumes from the stored page and advances the checkpoint when the page budget is reached", async () => {
    const repo = repository({ getCheckpoint: vi.fn().mockResolvedValue({ query: "Matrix", type: "movie", nextPage: 3, completed: false }) });
    searchCatalogueCandidates.mockResolvedValueOnce({
      results: [{ ...title, ids: { imdb: null, tmdb: null, mdblist: null } }], pagination: { page: 3, pages: 5, total: 10 },
    });
    const result = await syncCatalogue(repo, options);
    expect(searchCatalogueCandidates).toHaveBeenCalledWith({ q: "Matrix", page: 3, type: "movie" });
    expect(repo.saveCheckpoint).toHaveBeenCalledWith("trakt:movie:matrix", { query: "Matrix", type: "movie", nextPage: 4, completed: false });
    expect(result).toMatchObject({ pagesProcessed: 1, titlesSkipped: 1, completed: false, nextPage: 4 });
  });
});
