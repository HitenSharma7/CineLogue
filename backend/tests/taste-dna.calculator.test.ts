
import { describe, expect, it } from "vitest";
import {
  calculateTitleEngagement,
  calculateTasteDna,
} from "../src/modules/taste-dna/taste-dna.calculator";
import type {
  TasteDnaActivityRecords,
  TasteDnaMediaGenres,
  TasteDnaStatisticsRecords,
} from "../src/modules/taste-dna/taste-dna.repository";

function createActivity(
  overrides: Partial<TasteDnaActivityRecords> = {},
): TasteDnaActivityRecords {
  return {
    watchHistory: [],
    ratings: [],
    reviews: [],
    activeWatchlist: [],
    ...overrides,
  } as TasteDnaActivityRecords;
}

describe("calculateTitleEngagement", () => {
  it("returns an empty array when there is no activity", () => {
    expect(calculateTitleEngagement(createActivity())).toEqual([]);
  });

  it("awards 5 points for one watch", () => {
    const result = calculateTitleEngagement(
      createActivity({
        watchHistory: [
          { mediaItemId: "movie-1", watchCount: 1 },
        ],
      }),
    );

    expect(result[0].watchPoints).toBe(5);
    expect(result[0].engagementScore).toBe(5);
  });

  it("caps repeated-watch bonus at 2 points", () => {
    const result = calculateTitleEngagement(
      createActivity({
        watchHistory: [
          { mediaItemId: "movie-1", watchCount: 2 },
          { mediaItemId: "movie-2", watchCount: 3 },
          { mediaItemId: "movie-3", watchCount: 10 },
        ],
      }),
    );

    expect(result.map((item) => item.watchPoints)).toEqual([
      6, 7, 7,
    ]);
  });

  it("combines activity signals and caps title engagement at 10", () => {
    const result = calculateTitleEngagement(
      createActivity({
        watchHistory: [
          { mediaItemId: "movie-1", watchCount: 1 },
        ],
        ratings: [
          { mediaItemId: "movie-1", value: 4.5 },
        ],
        reviews: [
          { mediaItemId: "movie-1" },
        ],
        activeWatchlist: [
          { mediaItemId: "movie-1" },
        ],
      }),
    );

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      mediaItemId: "movie-1",
      watchPoints: 5,
      ratingPoints: 3,
      reviewPoints: 2,
      watchlistPoints: 1,
      engagementScore: 10,
    });
  });

  it("includes titles that have rating, review, or watchlist activity without a watch", () => {
    const result = calculateTitleEngagement(
      createActivity({
        ratings: [
          { mediaItemId: "rated-only", value: 4 },
        ],
        reviews: [
          { mediaItemId: "reviewed-only" },
        ],
        activeWatchlist: [
          { mediaItemId: "watchlist-only" },
        ],
      }),
    );

    expect(result).toHaveLength(3);
    expect(result.map((item) => item.engagementScore)).toEqual([
      3, 2, 1,
    ]);
  });
});

describe("calculateTasteDna", () => {
  it("runs the complete Taste DNA calculation pipeline", () => {
    const activity = createActivity({
      watchHistory: [
        { mediaItemId: "movie-1", watchCount: 1 },
        { mediaItemId: "series-1", watchCount: 2 },
      ],
      ratings: [
        { mediaItemId: "movie-1", value: 4.5 },
      ],
      reviews: [
        { mediaItemId: "movie-1" },
      ],
      activeWatchlist: [
        { mediaItemId: "movie-1" },
      ],
    });

    const mediaGenres = [
      {
        id: "movie-1",
        genres: [
          {
            genre: {
              id: "genre-1",
              name: "Action",
              slug: "action",
            },
          },
          {
            genre: {
              id: "genre-2",
              name: "Adventure",
              slug: "adventure",
            },
          },
        ],
      },
      {
        id: "series-1",
        genres: [
          {
            genre: {
              id: "genre-3",
              name: "Drama",
              slug: "drama",
            },
          },
        ],
      },
    ] as unknown as TasteDnaMediaGenres;

    const statisticsRecords = {
      watchHistory: [
        {
          watchCount: 1,
          mediaItem: {
            id: "movie-1",
            mediaType: "MOVIE",
          },
        },
        {
          watchCount: 2,
          mediaItem: {
            id: "series-1",
            mediaType: "SERIES",
          },
        },
      ],
      ratingAggregate: {
        _count: { _all: 1 },
        _avg: { value: 4.5 },
      },
      reviewCount: 1,
      activeWatchlistCount: 1,
    } as unknown as TasteDnaStatisticsRecords;

    const result = calculateTasteDna(
      activity,
      mediaGenres,
      statisticsRecords,
    );

    // Verify per-title engagement
    expect(result.titleEngagement).toHaveLength(2);

    expect(result.titleEngagement[0]).toMatchObject({
      mediaItemId: "movie-1",
      engagementScore: 10,
    });

    expect(result.titleEngagement[1]).toMatchObject({
      mediaItemId: "series-1",
      engagementScore: 6,
    });

    // Verify genre score distribution
    expect(result.genreEngagement).toHaveLength(3);

    // Verify normalized genre preferences
    expect(result.genrePreferences).toHaveLength(3);

    expect(
      result.genrePreferences.map((genre) => genre.slug),
    ).toEqual(["drama", "action", "adventure"]);

    expect(
      result.genrePreferences.reduce(
        (total, genre) => total + genre.percentage,
        0,
      ),
    ).toBeCloseTo(100);

    // Verify aggregated statistics
    expect(result.statistics).toMatchObject({
      uniqueWatchedTitles: 2,
      moviesWatched: 1,
      seriesWatched: 1,
      totalWatches: 3,
      ratedTitles: 1,
      reviewedTitles: 1,
      activeWatchlistTitles: 1,
      averageRating: 4.5,
    });

    expect(result.statistics.mostEngagedGenre?.slug).toBe(
  "drama",
    );
  });
});
