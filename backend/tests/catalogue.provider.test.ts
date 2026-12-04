
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/integrations/trakt/trakt.search", () => ({
  traktSearchService: {
    search: vi.fn(),
  },
}));

vi.mock("../src/integrations/trakt/trakt.details", () => ({
  traktDetailsService: {
    movie: vi.fn(),
    show: vi.fn(),
  },
}));

vi.mock("../src/modules/movies/movies.mapper", async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import("../src/modules/movies/movies.mapper")
    >();

  return {
    ...actual,
    mapDetailsResponse: vi.fn(),
  };
});

import { traktSearchService } from "../src/integrations/trakt/trakt.search";
import { traktDetailsService } from "../src/integrations/trakt/trakt.details";
import { mapDetailsResponse } from "../src/modules/movies/movies.mapper";
import { fetchCatalogueTitle } from "../src/modules/movies/catalogues/catalogue.provider";

import type {
  TitleSummary,
  TitleDetails,
} from "../src/modules/movies/movies.types";

const searchMock = vi.mocked(traktSearchService.search);
const movieDetailsMock = vi.mocked(traktDetailsService.movie);
const showDetailsMock = vi.mocked(traktDetailsService.show);
const mapDetailsResponseMock = vi.mocked(mapDetailsResponse);

const summary: TitleSummary = {
  ids: {
    imdb: "tt0944947",
    tmdb: 1399,
    mdblist: null,
  },
  title: "Game of Thrones",
  year: 2011,
  type: "series",
  poster: "https://example.com/poster.jpg",
  score: 85,
};

const details: TitleDetails = {
  ids: {
    imdb: "tt0944947",
    tmdb: 1399,
    mdblist: null,
  },
  title: "Game of Thrones",
  year: 2011,
  type: "series",
  poster: "https://example.com/details-poster.jpg",
  plot: "Nine noble families fight for control of the Iron Throne.",
  genres: ["Action", "Drama", "Fantasy", "Science Fiction"],
  runtime: null,
  releaseDate: null,
  director: null,
  cast: [],
  backdrop: null,
  rating: null,
};

const traktSearchItem = {
  title: "Game of Thrones",
  year: 2011,
  ids: {
    trakt: 123,
    imdb: "tt0944947",
    tmdb: 1399,
  },
};

function mockTraktSearch(
  item = traktSearchItem,
  type: "movie" | "show" = "show",
) {
  searchMock.mockResolvedValue({
    items: [
      {
        type,
        score: 85,
        item,
      },
    ],
    pagination: {
      page: 1,
      limit: 10,
      pageCount: 1,
      itemCount: 1,
    },
  } as never);
}

describe("fetchCatalogueTitle", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("fetches title details using the IMDb ID when available", async () => {
    mockTraktSearch();

    showDetailsMock.mockResolvedValue({} as never);
    mapDetailsResponseMock.mockReturnValue(details);

    await fetchCatalogueTitle(summary, "movie");

    expect(searchMock).toHaveBeenCalledWith({
      query: "tt0944947",
      type: "show",
      page: 1,
      limit: 10,
    });

    expect(showDetailsMock).toHaveBeenCalledWith("123");
    expect(movieDetailsMock).not.toHaveBeenCalled();
  });

  it("uses the TMDB ID when IMDb ID is unavailable", async () => {
    const tmdbOnlySummary: TitleSummary = {
      ...summary,
      ids: {
        imdb: null,
        tmdb: 1399,
        mdblist: null,
      },
    };

    mockTraktSearch({
      title: "Game of Thrones",
      year: 2011,
      ids: {
        trakt: 123,
        tmdb: 1399,
      },
    });

    showDetailsMock.mockResolvedValue({} as never);
    mapDetailsResponseMock.mockReturnValue(details);

    await fetchCatalogueTitle(tmdbOnlySummary, "series");

    expect(searchMock).toHaveBeenCalledWith({
      query: "1399",
      type: "show",
      page: 1,
      limit: 10,
    });

    expect(showDetailsMock).toHaveBeenCalledWith("123");
  });

  it("returns null when no usable provider ID exists", async () => {
    const invalidSummary: TitleSummary = {
      ...summary,
      ids: {
        imdb: null,
        tmdb: null,
        mdblist: null,
      },
    };

    const result = await fetchCatalogueTitle(invalidSummary, "movie");

    expect(result).toBeNull();
    expect(searchMock).not.toHaveBeenCalled();
    expect(mapDetailsResponseMock).not.toHaveBeenCalled();
  });

  it("returns null when Trakt does not find a matching title", async () => {
    searchMock.mockResolvedValue({
      items: [],
      pagination: {
        page: 1,
        limit: 10,
        pageCount: 1,
        itemCount: 0,
      },
    } as never);

    const result = await fetchCatalogueTitle(summary, "movie");

    expect(result).toBeNull();
    expect(showDetailsMock).not.toHaveBeenCalled();
    expect(mapDetailsResponseMock).not.toHaveBeenCalled();
  });

  it("maps title details and normalizes actual genres", async () => {
    const providerResponse = {
      title: "Game of Thrones",
      ids: { trakt: 123 },
      genres: ["drama"],
    };

    mockTraktSearch();
    showDetailsMock.mockResolvedValue(providerResponse as never);
    mapDetailsResponseMock.mockReturnValue(details);

    const result = await fetchCatalogueTitle(summary, "movie");

    expect(mapDetailsResponseMock).toHaveBeenCalledWith(
      providerResponse,
      { imdb: "tt0944947" },
    );

    expect(result).toEqual({
      ids: details.ids,
      title: "Game of Thrones",
      year: 2011,
      type: "series",
      poster: "https://example.com/details-poster.jpg",
      score: 85,
      plot: details.plot,
      genres: [
        { name: "Action", slug: "action" },
        { name: "Drama", slug: "drama" },
        { name: "Fantasy", slug: "fantasy" },
        { name: "Science Fiction", slug: "science-fiction" },
      ],
    });
  });

  it("uses the search poster when the details poster is missing", async () => {
    mockTraktSearch();
    showDetailsMock.mockResolvedValue({} as never);

    mapDetailsResponseMock.mockReturnValue({
      ...details,
      poster: null,
    });

    const result = await fetchCatalogueTitle(summary, "series");

    expect(result?.poster).toBe(summary.poster);
  });

  it("uses the fallback media type when summary has an unsupported type", async () => {
    const unsupportedSummary = {
      ...summary,
      type: "unknown",
    } as unknown as TitleSummary;

    mockTraktSearch(
      {
        title: "Game of Thrones",
        year: 2011,
        ids: {
          trakt: 123,
          imdb: "tt0944947",
          tmdb: 1399,
        },
      },
      "movie",
    );

    movieDetailsMock.mockResolvedValue({} as never);

    mapDetailsResponseMock.mockReturnValue({
      ...details,
      type: "unknown",
    } as unknown as TitleDetails);

    const result = await fetchCatalogueTitle(
      unsupportedSummary,
      "movie",
    );

    expect(searchMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: "movie" }),
    );

    expect(movieDetailsMock).toHaveBeenCalledWith("123");
    expect(result?.type).toBe("movie");
  });

  it("returns an empty genre array when details contain no genres", async () => {
    mockTraktSearch();
    showDetailsMock.mockResolvedValue({} as never);

    mapDetailsResponseMock.mockReturnValue({
      ...details,
      genres: [],
    });

    const result = await fetchCatalogueTitle(summary, "series");

    expect(result?.genres).toEqual([]);
  });

  it("passes the Trakt response to the details mapper", async () => {
    const providerResponse = {
      title: "Game of Thrones",
      genres: ["drama"],
    };

    mockTraktSearch();
    showDetailsMock.mockResolvedValue(providerResponse as never);
    mapDetailsResponseMock.mockReturnValue(details);

    await fetchCatalogueTitle(summary, "series");

    expect(mapDetailsResponseMock).toHaveBeenCalledWith(
      providerResponse,
      { imdb: "tt0944947" },
    );
  });
});
