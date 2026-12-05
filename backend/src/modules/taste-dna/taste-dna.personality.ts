
import type { TasteDnaActivityRecords } from "./taste-dna.repository";

/* =========================================================
   Classification configuration
========================================================= */

const MINIMUM_RATED_TITLES = 5;
const SELECTIVE_VIEWER_MINIMUM_WATCHED = 10;
const SELECTIVE_VIEWER_MAX_RATING_COVERAGE = 40;

const GENEROUS_RATER_MINIMUM_AVERAGE = 4.0;
const HARSH_CRITIC_MAXIMUM_AVERAGE = 2.5;

/* =========================================================
   Public result types
========================================================= */

export type RatingPersonalityId =
  | "GENEROUS_RATER"
  | "BALANCED_CRITIC"
  | "HARSH_CRITIC"
  | "SELECTIVE_VIEWER";

export interface TasteDnaRatingPersonalityResult {
  status: "READY" | "BUILDING_PROFILE";
  personality: RatingPersonalityId | null;
  averageRating: number | null;
  ratedTitles: number;
  watchedTitles: number;
  ratingCoveragePercentage: number;
  explanation: string;
}

/* =========================================================
   Rating personality calculation
========================================================= */

/**
 * Classifies rating behaviour using persisted watch history
 * and ratings.
 *
 * Selective Viewer takes priority when the user has watched
 * at least ten distinct titles and rated no more than 40%
 * of the titles they have both watched and rated.
 *
 * A minimum of five distinct ratings is required before
 * assigning a definitive personality.
 */
export function calculateRatingPersonality(
  activity: TasteDnaActivityRecords,
): TasteDnaRatingPersonalityResult {
  const watchedTitleIds = new Set(
    activity.watchHistory.map((record) => record.mediaItemId),
  );

  const ratedTitleIds = new Set(
    activity.ratings.map((record) => record.mediaItemId),
  );

  const watchedTitles = watchedTitleIds.size;
  const ratedTitles = ratedTitleIds.size;

  const ratedWatchedTitles = Array.from(ratedTitleIds).filter(
    (mediaItemId) => watchedTitleIds.has(mediaItemId),
  ).length;

  const ratingCoveragePercentage =
    watchedTitles === 0
      ? 0
      : (ratedWatchedTitles / watchedTitles) * 100;

  const uniqueRatings = Array.from(
  new Map(
    activity.ratings.map((rating) => [
      rating.mediaItemId,
      rating,
    ]),
  ).values(),
);

const averageRating =
  ratedTitles === 0
    ? null
    : uniqueRatings.reduce(
        (total, rating) => total + Number(rating.value),
        0,
      ) / ratedTitles;

  if (ratedTitles < MINIMUM_RATED_TITLES) {
    return {
      status: "BUILDING_PROFILE",
      personality: null,
      averageRating,
      ratedTitles,
      watchedTitles,
      ratingCoveragePercentage,
      explanation:
        `Rate at least ${MINIMUM_RATED_TITLES} distinct titles to establish your rating personality.`,
    };
  }

  /* Selective Viewer has classification priority. */

  if (
    watchedTitles >= SELECTIVE_VIEWER_MINIMUM_WATCHED &&
    ratingCoveragePercentage <=
      SELECTIVE_VIEWER_MAX_RATING_COVERAGE
  ) {
    return {
      status: "READY",
      personality: "SELECTIVE_VIEWER",
      averageRating,
      ratedTitles,
      watchedTitles,
      ratingCoveragePercentage,
      explanation:
        `You have rated only ${ratingCoveragePercentage.toFixed(1)}% of the titles you have watched, suggesting a selective approach to rating.`,
    };
  }

  if (averageRating === null) {
    throw new Error(
      "Average rating is unavailable despite sufficient rating records.",
    );
  }

  if (averageRating >= GENEROUS_RATER_MINIMUM_AVERAGE) {
    return {
      status: "READY",
      personality: "GENEROUS_RATER",
      averageRating,
      ratedTitles,
      watchedTitles,
      ratingCoveragePercentage,
      explanation:
        `Your average rating of ${averageRating.toFixed(2)} indicates a generous rating pattern.`,
    };
  }

  if (averageRating <= HARSH_CRITIC_MAXIMUM_AVERAGE) {
    return {
      status: "READY",
      personality: "HARSH_CRITIC",
      averageRating,
      ratedTitles,
      watchedTitles,
      ratingCoveragePercentage,
      explanation:
        `Your average rating of ${averageRating.toFixed(2)} indicates a demanding rating pattern.`,
    };
  }

  return {
    status: "READY",
    personality: "BALANCED_CRITIC",
    averageRating,
    ratedTitles,
    watchedTitles,
    ratingCoveragePercentage,
    explanation:
      `Your average rating of ${averageRating.toFixed(2)} indicates a balanced rating pattern.`,
  };
}
