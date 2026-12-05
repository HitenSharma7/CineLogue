
import { describe, expect, it } from "vitest";
import {
  calculateTasteDnaStatistics,
} from "../src/modules/taste-dna/taste-dna.calculator";
import type {
  GenrePreference,
} from "../src/modules/taste-dna/taste-dna.calculator";
import type {
  TasteDnaStatisticsRecords,
} from "../src/modules/taste-dna/taste-dna.repository";

function createStatisticsRecords(
  overrides: Partial<TasteDnaStatisticsRecords> = {},
): TasteDnaStatisticsRecords {
  return {
    watchHistory: [],
    ratingAggregate: {
      _count: { _all: 0 },
      _avg: { value: null },
    },
    reviewCount: 0,
    activeWatchlistCount: 0,
    ...overrides,
  } as TasteDnaStatisticsRecords;
}

const sampleGenre: GenrePreference = {
  genreId: "genre-1",
  name: "Action",
  slug: "action",
  score: 40,
  percentage: 50,
};

describe("calculateTasteDnaStatistics", () => {
  it("calculates movie and series counts correctly", () => {
    const records = createStatisticsRecords({
      watchHistory: [
        {
          watchCount: 1,
          mediaItem: { id: "m1", mediaType: "MOVIE" },
        },
        {
          watchCount: 2,
          mediaItem: { id: "m2", mediaType: "MOVIE" },
        },
        {
          watchCount: 1,
          mediaItem: { id: "s1", mediaType: "SERIES" },
        },
      ],
    });

    const result = calculateTasteDnaStatistics(records, []);

    expect(result.uniqueWatchedTitles).toBe(3);
    expect(result.moviesWatched).toBe(2);
    expect(result.seriesWatched).toBe(1);
  });

  it("calculates total watches including repeated watches", () => {
    const records = createStatisticsRecords({
      watchHistory: [
        {
          watchCount: 3,
          mediaItem: { id: "m1", mediaType: "MOVIE" },
        },
        {
          watchCount: 2,
          mediaItem: { id: "s1", mediaType: "SERIES" },
        },
      ],
    });

    const result = calculateTasteDnaStatistics(records, []);

    expect(result.totalWatches).toBe(5);
  });

  it("returns rating, review, and active watchlist counts", () => {
    const records = createStatisticsRecords({
      ratingAggregate: {
        _count: { _all: 4 },
        _avg: { value: 4.25 },
      },
      reviewCount: 3,
      activeWatchlistCount: 6,
    });

    const result = calculateTasteDnaStatistics(records, []);

    expect(result.ratedTitles).toBe(4);
    expect(result.reviewedTitles).toBe(3);
    expect(result.activeWatchlistTitles).toBe(6);
  });

  it("converts the average rating into a number", () => {
    const records = createStatisticsRecords({
      ratingAggregate: {
        _count: { _all: 2 },
        _avg: { value: 4.5 },
      },
    });

    const result = calculateTasteDnaStatistics(records, []);

    expect(result.averageRating).toBe(4.5);
    expect(typeof result.averageRating).toBe("number");
  });

  it("returns null average rating when no ratings exist", () => {
    const records = createStatisticsRecords();

    const result = calculateTasteDnaStatistics(records, []);

    expect(result.averageRating).toBeNull();
  });

  it("selects the most engaged genre from the first preference", () => {
    const records = createStatisticsRecords();

    const result = calculateTasteDnaStatistics(records, [
      sampleGenre,
      {
        genreId: "genre-2",
        name: "Drama",
        slug: "drama",
        score: 30,
        percentage: 37.5,
      },
    ]);

    expect(result.mostEngagedGenre).toEqual(sampleGenre);
  });

  it("returns null most engaged genre when preferences are empty", () => {
    const records = createStatisticsRecords();

    const result = calculateTasteDnaStatistics(records, []);

    expect(result.mostEngagedGenre).toBeNull();
  });

  it("handles an empty activity dataset correctly", () => {
    const records = createStatisticsRecords();

    const result = calculateTasteDnaStatistics(records, []);

    expect(result).toEqual({
      uniqueWatchedTitles: 0,
      moviesWatched: 0,
      seriesWatched: 0,
      totalWatches: 0,
      ratedTitles: 0,
      reviewedTitles: 0,
      activeWatchlistTitles: 0,
      averageRating: null,
      mostEngagedGenre: null,
    });
  });
});
