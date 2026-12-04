
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/integrations/trakt/trakt.client", () => ({
  traktGet: vi.fn(),
}));

import { traktGet } from "../src/integrations/trakt/trakt.client";
import { traktSearchService } from "../src/integrations/trakt/trakt.search";

const mockedTraktGet = vi.mocked(traktGet);

describe("Trakt search service", () => {
  beforeEach(() => {
    mockedTraktGet.mockReset();
  });

  it("searches a specified type and passes year and pagination", async () => {
    const movie = {
      title: "Dune",
      year: 2021,
      ids: {
        trakt: 123,
        slug: "dune-2021",
        imdb: "tt1160419",
        tmdb: 438631,
      },
    };

    mockedTraktGet.mockResolvedValue({
      found: true,
      response: {
        data: [{ score: 9.2, movie }],
        headers: new Headers({
          "X-Pagination-Page": "3",
          "X-Pagination-Limit": "15",
          "X-Pagination-Page-Count": "10",
          "X-Pagination-Item-Count": "140",
        }),
      },
    } as never);

    const result = await traktSearchService.search({
      query: " Dune ",
      type: "movie",
      year: 2021,
      page: 3,
      limit: 15,
    });

    expect(mockedTraktGet).toHaveBeenCalledWith("/search/movie", {
      query: "Dune",
      page: 3,
      limit: 15,
      year: 2021,
    });

    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toEqual({
      type: "movie",
      score: 9.2,
      item: movie,
    });

    expect(result.pagination).toEqual({
      page: 3,
      limit: 15,
      pageCount: 10,
      itemCount: 140,
    });
  });

  it("searches movies and shows concurrently when type is omitted", async () => {
    mockedTraktGet.mockResolvedValue({
      found: true,
      response: {
        data: [],
        headers: new Headers(),
      },
    } as never);

    const result = await traktSearchService.search({
      query: "Arrival",
    });

    expect(mockedTraktGet).toHaveBeenCalledTimes(2);

    expect(mockedTraktGet).toHaveBeenCalledWith("/search/movie", {
      query: "Arrival",
      page: 1,
      limit: 20,
      year: undefined,
    });

    expect(mockedTraktGet).toHaveBeenCalledWith("/search/show", {
      query: "Arrival",
      page: 1,
      limit: 20,
      year: undefined,
    });

    expect(result.items).toEqual([]);

    expect(result.pagination).toEqual({
      page: 1,
      limit: 20,
      pageCount: null,
      itemCount: null,
    });
  });

  it("returns empty results for a too-short query without calling the provider", async () => {
    const result = await traktSearchService.search({
      query: "x",
    });

    expect(result.items).toEqual([]);

    expect(result.pagination).toEqual({
      page: 1,
      limit: 20,
      pageCount: null,
      itemCount: null,
    });

    expect(mockedTraktGet).not.toHaveBeenCalled();
  });

  it("caps the limit and handles a 404 response", async () => {
    mockedTraktGet.mockResolvedValue({
      found: false,
    } as never);

    const result = await traktSearchService.search({
      query: "Batman",
      type: "show",
      limit: 1000,
    });

    expect(mockedTraktGet).toHaveBeenCalledWith("/search/show", {
      query: "Batman",
      page: 1,
      limit: 100,
      year: undefined,
    });

    expect(result.items).toEqual([]);

    expect(result.pagination).toEqual({
      page: 1,
      limit: 100,
      pageCount: null,
      itemCount: null,
    });
  });
});
