import type {
  TasteDnaActivityRecords,
  TasteDnaMediaGenres,
  TasteDnaStatisticsRecords,
} from "./taste-dna.repository";

/* =========================================================
   Engagement scoring constants
========================================================= */

const WATCH_BASE_POINTS = 5;
const REPEAT_WATCH_BONUS_CAP = 2;

const RATING_POINTS = 3;
const REVIEW_POINTS = 2;
const WATCHLIST_POINTS = 1;

const MAX_TITLE_ENGAGEMENT_SCORE = 10;

/* =========================================================
   Per-title engagement result
========================================================= */

export interface TitleEngagement {
  mediaItemId: string;
  watchCount: number;
  watchPoints: number;
  ratingPoints: number;
  reviewPoints: number;
  watchlistPoints: number;
  engagementScore: number;
}

/* =========================================================
   Activity signal aggregation
========================================================= */

export function calculateTitleEngagement(
  activity: TasteDnaActivityRecords,
): TitleEngagement[] {
  const titleIds = new Set<string>();

  for (const record of activity.watchHistory) {
    titleIds.add(record.mediaItemId);
  }

  for (const record of activity.ratings) {
    titleIds.add(record.mediaItemId);
  }

  for (const record of activity.reviews) {
    titleIds.add(record.mediaItemId);
  }

  for (const record of activity.activeWatchlist) {
    titleIds.add(record.mediaItemId);
  }

  const watchCounts = new Map<string, number>();
  const ratedTitles = new Set<string>();
  const reviewedTitles = new Set<string>();
  const watchlistedTitles = new Set<string>();

  for (const record of activity.watchHistory) {
    watchCounts.set(record.mediaItemId, record.watchCount);
  }

  for (const record of activity.ratings) {
    ratedTitles.add(record.mediaItemId);
  }

  for (const record of activity.reviews) {
    reviewedTitles.add(record.mediaItemId);
  }

  for (const record of activity.activeWatchlist) {
    watchlistedTitles.add(record.mediaItemId);
  }

  return Array.from(titleIds).map((mediaItemId) => {
    const watchCount = watchCounts.get(mediaItemId) ?? 0;

    const watchPoints =
      watchCount > 0
        ? WATCH_BASE_POINTS +
          Math.min(watchCount - 1, REPEAT_WATCH_BONUS_CAP)
        : 0;

    const ratingPoints = ratedTitles.has(mediaItemId)
      ? RATING_POINTS
      : 0;

    const reviewPoints = reviewedTitles.has(mediaItemId)
      ? REVIEW_POINTS
      : 0;

    const watchlistPoints = watchlistedTitles.has(mediaItemId)
      ? WATCHLIST_POINTS
      : 0;

    const engagementScore = Math.min(
      watchPoints +
        ratingPoints +
        reviewPoints +
        watchlistPoints,
      MAX_TITLE_ENGAGEMENT_SCORE,
    );

    return {
      mediaItemId,
      watchCount,
      watchPoints,
      ratingPoints,
      reviewPoints,
      watchlistPoints,
      engagementScore,
    };
  });
}

/* =========================================================
   Genre score distribution
========================================================= */

export interface GenreEngagement {
  genreId: string;
  name: string;
  slug: string;
  score: number;
}

/**
 * Distributes each title's engagement score equally
 * across its associated genres.
 *
 * Titles without genres are excluded from genre scoring.
 */
export function calculateGenreEngagement(
  titleEngagement: TitleEngagement[],
  mediaGenres: TasteDnaMediaGenres,
): GenreEngagement[] {
  const engagementByMediaId = new Map(
    titleEngagement.map((title) => [
      title.mediaItemId,
      title.engagementScore,
    ]),
  );

  const genreScores = new Map<
    string,
    GenreEngagement
  >();

  for (const media of mediaGenres) {
    const engagementScore =
      engagementByMediaId.get(media.id) ?? 0;

    if (engagementScore === 0 || media.genres.length === 0) {
      continue;
    }

    const contribution =
      engagementScore / media.genres.length;

    for (const mediaGenre of media.genres) {
      const genre = mediaGenre.genre;
      const existing = genreScores.get(genre.id);

      if (existing) {
        existing.score += contribution;
      } else {
        genreScores.set(genre.id, {
          genreId: genre.id,
          name: genre.name,
          slug: genre.slug,
          score: contribution,
        });
      }
    }
  }

  return Array.from(genreScores.values());
}

/* =========================================================
   Genre normalization and top-five preferences
========================================================= */

export interface GenrePreference {
  genreId: string;
  name: string;
  slug: string;
  score: number;
  percentage: number;
}

const MAX_GENRE_PREFERENCES = 5;

/**
 * Normalizes genre engagement scores into percentages,
 * sorts them deterministically, and returns the top five.
 *
 * Percentages are calculated against the total score
 * across ALL genres, not just the top five.
 */
export function calculateTopGenrePreferences(
  genreEngagement: GenreEngagement[],
): GenrePreference[] {
  if (genreEngagement.length === 0) {
    return [];
  }

  const totalScore = genreEngagement.reduce(
    (total, genre) => total + genre.score,
    0,
  );

  if (totalScore <= 0) {
    return [];
  }

  return genreEngagement
    .map((genre) => ({
      ...genre,
      percentage: (genre.score / totalScore) * 100,
    }))
    .sort((a, b) => {
      if (b.percentage !== a.percentage) {
        return b.percentage - a.percentage;
      }

      return a.slug.localeCompare(b.slug);
    })
    .slice(0, MAX_GENRE_PREFERENCES);
}

/* =========================================================
   Taste DNA statistics
========================================================= */

export interface TasteDnaStatistics {
  uniqueWatchedTitles: number;
  moviesWatched: number;
  seriesWatched: number;
  totalWatches: number;
  ratedTitles: number;
  reviewedTitles: number;
  activeWatchlistTitles: number;
  averageRating: number | null;
  mostEngagedGenre: GenrePreference | null;
}

/**
 * Calculates user statistics from persisted activity records.
 *
 * Genre preference is supplied by the existing genre
 * calculation pipeline.
 */
export function calculateTasteDnaStatistics(
  records: TasteDnaStatisticsRecords,
  genrePreferences: GenrePreference[],
): TasteDnaStatistics {
  const uniqueWatchedTitles = records.watchHistory.length;

  const moviesWatched = records.watchHistory.filter(
    (record) => record.mediaItem.mediaType === "MOVIE",
  ).length;

  const seriesWatched = records.watchHistory.filter(
    (record) => record.mediaItem.mediaType === "SERIES",
  ).length;

  const totalWatches = records.watchHistory.reduce(
    (total, record) => total + record.watchCount,
    0,
  );

  const averageRating =
    records.ratingAggregate._avg.value === null
      ? null
      : Number(records.ratingAggregate._avg.value);

  return {
    uniqueWatchedTitles,
    moviesWatched,
    seriesWatched,
    totalWatches,
    ratedTitles: records.ratingAggregate._count._all,
    reviewedTitles: records.reviewCount,
    activeWatchlistTitles: records.activeWatchlistCount,
    averageRating,
    mostEngagedGenre: genrePreferences[0] ?? null,
  };
}

/* =========================================================
   Complete Taste DNA calculation pipeline
========================================================= */

export interface TasteDnaCalculationResult {
  titleEngagement: TitleEngagement[];
  genreEngagement: GenreEngagement[];
  genrePreferences: GenrePreference[];
  statistics: TasteDnaStatistics;
}

/**
 * Runs the complete deterministic Taste DNA calculation
 * pipeline using already-retrieved repository records.
 *
 * This function performs no database operations.
 */
export function calculateTasteDna(
  activity: TasteDnaActivityRecords,
  mediaGenres: TasteDnaMediaGenres,
  statisticsRecords: TasteDnaStatisticsRecords,
): TasteDnaCalculationResult {
  const titleEngagement = calculateTitleEngagement(activity);

  const genreEngagement = calculateGenreEngagement(
    titleEngagement,
    mediaGenres,
  );

  const genrePreferences = calculateTopGenrePreferences(
    genreEngagement,
  );

  const statistics = calculateTasteDnaStatistics(
    statisticsRecords,
    genrePreferences,
  );

  return {
    titleEngagement,
    genreEngagement,
    genrePreferences,
    statistics,
  };
}
