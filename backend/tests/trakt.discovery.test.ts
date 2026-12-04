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
        data: [
          {
            watchers: 123,
            movie: {
              title: "Example",
              ids: { trakt: 123 },
            },
          },
        ],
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
      extended: "images",
      languages: undefined,
      genres: undefined,
    });

    expect(result.items).toHaveLength(1);
    expect(result.pagination).toEqual({
      page: 2,
      limit: 25,
      pageCount: 8,
      itemCount: 187,
    });
  });

  it("rejects an invalid page number", async () => {
    await expect(
      traktDiscoveryService.popularShows({ page: 0, limit: 999 }),
    ).rejects.toMatchObject({
      statusCode: 400,
      code: "INVALID_PAGE",
    });

    expect(mockedTraktGet).not.toHaveBeenCalled();
  });

  it("caps the requested limit at 100", async () => {
    mockedTraktGet.mockResolvedValue({
      found: true,
      response: {
        data: [],
        headers: new Headers(),
      },
    } as never);

    await traktDiscoveryService.popularShows({ page: 1, limit: 999 });

    expect(mockedTraktGet).toHaveBeenCalledWith("/shows/popular", {
      page: 1,
      limit: 100,
      extended: "images",
      languages: undefined,
      genres: undefined,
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

    const expectedParams = {
      page: 1,
      limit: 20,
      extended: "images",
      languages: undefined,
      genres: undefined,
    };

    expect(mockedTraktGet).toHaveBeenNthCalledWith(
      1,
      "/shows/trending",
      expectedParams,
    );
    expect(mockedTraktGet).toHaveBeenNthCalledWith(
      2,
      "/movies/popular",
      expectedParams,
    );
    expect(mockedTraktGet).toHaveBeenNthCalledWith(
      3,
      "/shows/anticipated",
      expectedParams,
    );
  });
});