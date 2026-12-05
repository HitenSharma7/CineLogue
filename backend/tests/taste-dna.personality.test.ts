
import { describe, expect, it } from "vitest";

import {
  calculateRatingPersonality,
} from "../src/modules/taste-dna/taste-dna.personality";

import type {
  TasteDnaActivityRecords,
} from "../src/modules/taste-dna/taste-dna.repository";

/* =========================================================
   Test fixtures
========================================================= */

function createActivity(
  watchedCount = 0,
  ratings: Array<{ mediaItemId: string; value: number }> = [],
): TasteDnaActivityRecords {
  return {
    watchHistory: Array.from(
      { length: watchedCount },
      (_, index) => ({
        mediaItemId: `title-${index + 1}`,
        watchCount: 1,
      }),
    ),
    ratings,
    reviews: [],
    activeWatchlist: [],
  } as TasteDnaActivityRecords;
}

/* =========================================================
   Minimum rating evidence
========================================================= */

describe("calculateRatingPersonality", () => {
  it("returns BUILDING_PROFILE with fewer than five ratings", () => {
    const result = calculateRatingPersonality(
      createActivity(5, [
        { mediaItemId: "title-1", value: 4 },
        { mediaItemId: "title-2", value: 5 },
        { mediaItemId: "title-3", value: 3 },
        { mediaItemId: "title-4", value: 4 },
      ]),
    );

    expect(result.status).toBe("BUILDING_PROFILE");
    expect(result.personality).toBeNull();
    expect(result.ratedTitles).toBe(4);
  });

  it("returns BUILDING_PROFILE when no ratings exist", () => {
    const result = calculateRatingPersonality(
      createActivity(5),
    );

    expect(result.status).toBe("BUILDING_PROFILE");
    expect(result.personality).toBeNull();
    expect(result.averageRating).toBeNull();
  });
});

/* =========================================================
   Rating personality classifications
========================================================= */

describe("rating personality classifications", () => {
  it("classifies Generous Rater at an average of 4.0", () => {
    const result = calculateRatingPersonality(
      createActivity(10, [
        { mediaItemId: "title-1", value: 4 },
        { mediaItemId: "title-2", value: 4 },
        { mediaItemId: "title-3", value: 4 },
        { mediaItemId: "title-4", value: 4 },
        { mediaItemId: "title-5", value: 4 },
      ]),
    );

    expect(result.personality).toBe("GENEROUS_RATER");
    expect(result.averageRating).toBe(4);
  });

  it("classifies Balanced Critic for an average between 2.5 and 4.0", () => {
    const result = calculateRatingPersonality(
      createActivity(10, [
        { mediaItemId: "title-1", value: 3 },
        { mediaItemId: "title-2", value: 3.5 },
        { mediaItemId: "title-3", value: 3 },
        { mediaItemId: "title-4", value: 3.5 },
        { mediaItemId: "title-5", value: 3 },
      ]),
    );

    expect(result.personality).toBe("BALANCED_CRITIC");
  });

  it("classifies Harsh Critic at an average of 2.5", () => {
    const result = calculateRatingPersonality(
      createActivity(10, [
        { mediaItemId: "title-1", value: 2 },
        { mediaItemId: "title-2", value: 2.5 },
        { mediaItemId: "title-3", value: 3 },
        { mediaItemId: "title-4", value: 2.5 },
        { mediaItemId: "title-5", value: 2.5 },
      ]),
    );

    expect(result.personality).toBe("HARSH_CRITIC");
  });

  it("classifies Selective Viewer when rating coverage is exactly 40%", () => {
    const result = calculateRatingPersonality(
      createActivity(20, [
        { mediaItemId: "title-1", value: 5 },
        { mediaItemId: "title-2", value: 5 },
        { mediaItemId: "title-3", value: 5 },
        { mediaItemId: "title-4", value: 5 },
        { mediaItemId: "title-5", value: 5 },
        { mediaItemId: "title-6", value: 5 },
        { mediaItemId: "title-7", value: 5 },
        { mediaItemId: "title-8", value: 5 },
      ]),
    );

    expect(result.personality).toBe("SELECTIVE_VIEWER");
    expect(result.ratingCoveragePercentage).toBe(40);
  });

  it("does not classify Selective Viewer below ten watched titles", () => {
    const result = calculateRatingPersonality(
      createActivity(9, [
        { mediaItemId: "title-1", value: 5 },
        { mediaItemId: "title-2", value: 5 },
        { mediaItemId: "title-3", value: 5 },
        { mediaItemId: "title-4", value: 5 },
        { mediaItemId: "title-5", value: 5 },
      ]),
    );

    expect(result.personality).toBe("GENEROUS_RATER");
  });

  it("gives Selective Viewer priority over average rating", () => {
    const result = calculateRatingPersonality(
      createActivity(20, [
        { mediaItemId: "title-1", value: 5 },
        { mediaItemId: "title-2", value: 5 },
        { mediaItemId: "title-3", value: 5 },
        { mediaItemId: "title-4", value: 5 },
        { mediaItemId: "title-5", value: 5 },
      ]),
    );

    expect(result.personality).toBe("SELECTIVE_VIEWER");
  });
});

/* =========================================================
   Rating coverage and statistics
========================================================= */

describe("rating coverage and statistics", () => {
  it("calculates coverage using only titles both watched and rated", () => {
    const result = calculateRatingPersonality(
      createActivity(10, [
        { mediaItemId: "title-1", value: 4 },
        { mediaItemId: "title-2", value: 4 },
        { mediaItemId: "title-3", value: 4 },
        { mediaItemId: "title-4", value: 4 },
        { mediaItemId: "title-5", value: 4 },
        { mediaItemId: "unwatched-rated-1", value: 4 },
      ]),
    );

    expect(result.watchedTitles).toBe(10);
    expect(result.ratedTitles).toBe(6);
    expect(result.ratingCoveragePercentage).toBe(50);
    expect(result.personality).toBe("GENEROUS_RATER");
  });

  it("calculates the average rating correctly", () => {
    const result = calculateRatingPersonality(
      createActivity(5, [
        { mediaItemId: "title-1", value: 2 },
        { mediaItemId: "title-2", value: 3 },
        { mediaItemId: "title-3", value: 4 },
        { mediaItemId: "title-4", value: 5 },
        { mediaItemId: "title-5", value: 4 },
      ]),
    );

    expect(result.averageRating).toBe(3.6);
    expect(result.personality).toBe("BALANCED_CRITIC");
  });

  it("does not double-count duplicate rating records for the same title", () => {
    const result = calculateRatingPersonality(
      createActivity(5, [
        { mediaItemId: "title-1", value: 5 },
        { mediaItemId: "title-1", value: 5 },
        { mediaItemId: "title-2", value: 5 },
        { mediaItemId: "title-3", value: 5 },
        { mediaItemId: "title-4", value: 5 },
        { mediaItemId: "title-5", value: 5 },
      ]),
    );

    expect(result.ratedTitles).toBe(5);
    expect(result.averageRating).toBe(5);
  });
});
