import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/modules/movies/movies.service", () => ({
  getTitleDetails: vi.fn(),
}));
vi.mock("../src/modules/watchlist/watchlist.repository", () => ({
  watchlistRepository: {
    add: vi.fn(),
    findMany: vi.fn(),
    remove: vi.fn(),
  },
}));

import { getTitleDetails } from "../src/modules/movies/movies.service";
import { watchlistRepository } from "../src/modules/watchlist/watchlist.repository";
import { addTitleToWatchlist, getUserWatchlist, removeTitleFromWatchlist } from "../src/modules/watchlist/watchlist.service";

const getDetailsMock = vi.mocked(getTitleDetails);
const addMock = vi.mocked(watchlistRepository.add);
const findManyMock = vi.mocked(watchlistRepository.findMany);
const removeMock = vi.mocked(watchlistRepository.remove);

const details = {
  ids: { imdb: "tt0111161", tmdb: 278, mdblist: null },
  title: "The Shawshank Redemption",
  year: 1994,
  type: "movie",
  poster: "https://example.com/poster.jpg",
  plot: "Two imprisoned men bond over several years.",
  genres: ["Drama"],
  runtime: 142,
  releaseDate: "1994-09-23",
  director: ["Frank Darabont"],
  cast: [],
  credits: null,
  backdrop: null,
  rating: null,
  trailer: null,
} as Awaited<ReturnType<typeof getTitleDetails>>;

describe("watchlist service", () => {
  beforeEach(() => vi.resetAllMocks());

  it("resolves title details and persists the normalized IMDb identity", async () => {
    getDetailsMock.mockResolvedValue(details);
    addMock.mockResolvedValue({ id: "watch-1" } as never);

    await addTitleToWatchlist("user-1", { id: "tt0111161", type: "movie" });

    expect(getDetailsMock).toHaveBeenCalledWith({ id: "tt0111161" }, { type: "movie" });
    expect(addMock).toHaveBeenCalledWith(expect.objectContaining({
      userId: "user-1",
      provider: "IMDB",
      externalId: "tt0111161",
      title: "The Shawshank Redemption",
      mediaType: "MOVIE",
      year: 1994,
      runtime: 142,
    }));
  });

  it("uses TMDb identity when IMDb ID is unavailable", async () => {
    getDetailsMock.mockResolvedValue({
      ...details,
      ids: { imdb: null, tmdb: 278, mdblist: null },
    });
    addMock.mockResolvedValue({ id: "watch-2" } as never);

    await addTitleToWatchlist("user-1", { id: "278", type: "movie" });

    expect(addMock).toHaveBeenCalledWith(expect.objectContaining({
      provider: "TMDB",
      externalId: "278",
    }));
  });

  it("returns items with pagination metadata", async () => {
    findManyMock.mockResolvedValue({ items: [{ id: "watch-1" }], total: 21 } as never);

    await expect(getUserWatchlist("user-1", { page: 2, limit: 20 })).resolves.toEqual({
      items: [{ id: "watch-1" }],
      pagination: { page: 2, limit: 20, total: 21, pages: 2 },
    });
    expect(findManyMock).toHaveBeenCalledWith("user-1", 2, 20);
  });

  it("delegates removal with the authenticated user ID", async () => {
    removeMock.mockResolvedValue(undefined);
    await removeTitleFromWatchlist("user-1", "media-1");
    expect(removeMock).toHaveBeenCalledWith("user-1", "media-1");
  });
});
