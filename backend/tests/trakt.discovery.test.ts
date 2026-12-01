import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/integrations/trakt/trakt.client", () => ({
  traktGet: vi.fn(),
}));

import { traktGet } from "../src/integrations/trakt/trakt.client";
import { traktDiscoveryService } from "../src/integrations/trakt/trakt.discovery";

const mockedTraktGet = vi.mocked(traktGet);

describe("Trakt discovery service", () => {
  beforeEach(() => {
    mockedTraktGet.mockReset();
  });

  it("requests trending movies with normalized pagination", async () => {
    mockedTraktGet.mockResolvedValue({
      found: true,
      response: {
        data: [{ watchers: 123, movie: { title: "Example" } }],
        headers: new Headers({
          "X-Pagination-Page": "2",
          "X-Pagination-Limit": "25",
          "X-Pagination-Page-Count": "8",
          "X-Pagination-Item-Count": "187",
        }),
      },
    } as never);

    const result = await traktDiscoveryService.trendingMovies({
      page: 2,
      limit: 25,
    });

    expect(mockedTraktGet).toHaveBeenCalledWith("/movies/trending", {
      page: 2,
      limit: 25,
    });
    expect(result.items).toHaveLength(1);
    expect(result.pagination).toEqual({
      page: 2,
      limit: 25,
      pageCount: 8,
      itemCount: 187,
    });
  });

  it("defaults invalid pagination and caps limit at 100", async () => {
    mockedTraktGet.mockResolvedValue({
      found: true,
      response: {
        data: [],
        headers: new Headers(),
      },
    } as never);

    await traktDiscoveryService.popularShows({ page: 0, limit: 999 });

    expect(mockedTraktGet).toHaveBeenCalledWith("/shows/popular", {
      page: 1,
      limit: 100,
    });
  });

  it("returns an empty page for a provider 404", async () => {
    mockedTraktGet.mockResolvedValue({ found: false } as never);

    const result = await traktDiscoveryService.anticipatedMovies();

    expect(result.items).toEqual([]);
    expect(result.pagination).toEqual({
      page: 1,
      limit: 20,
      pageCount: null,
      itemCount: null,
    });
  });

  it("exposes separate movie and show discovery endpoints", async () => {
    mockedTraktGet.mockResolvedValue({
      found: true,
      response: { data: [], headers: new Headers() },
    } as never);

    await traktDiscoveryService.trendingShows();
    await traktDiscoveryService.popularMovies();
    await traktDiscoveryService.anticipatedShows();

    expect(mockedTraktGet).toHaveBeenNthCalledWith(1, "/shows/trending", {
      page: 1,
      limit: 20,
    });
    expect(mockedTraktGet).toHaveBeenNthCalledWith(2, "/movies/popular", {
      page: 1,
      limit: 20,
    });
    expect(mockedTraktGet).toHaveBeenNthCalledWith(3, "/shows/anticipated", {
      page: 1,
      limit: 20,
    });
  });
});
