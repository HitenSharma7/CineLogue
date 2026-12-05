
import type {
  TasteDnaActivityRecords,
  TasteDnaMediaGenres,
} from "./taste-dna.repository";

import type { GenreEngagement } from "./taste-dna.calculator";

/* =========================================================
   Archetype configuration
========================================================= */

export type ArchetypeId =
  | "MIND_BENDER"
  | "CINEPHILE"
  | "VISIONARY"
  | "DARK_OBSERVER"
  | "HEART_COLLECTOR"
  | "WORLD_EXPLORER"
  | "ADVENTURER"
  | "NOSTALGIC_SOUL";

interface ArchetypeDefinition {
  id: ArchetypeId;
  name: string;
  genreAffinities: Record<string, number>;
  usesGenreDiversity?: boolean;
  usesReleaseYear?: boolean;
}

const ARCHETYPES: ArchetypeDefinition[] = [
  {
    id: "MIND_BENDER",
    name: "Mind Bender",
    genreAffinities: {
      mystery: 3,
      "science-fiction": 3,
      thriller: 2,
      crime: 1,
      horror: 1,
      documentary: 0,
      animation: 1,
      fantasy: 1,
    },
  },
  {
    id: "CINEPHILE",
    name: "Cinephile",
    genreAffinities: {
      mystery: 1,
      "science-fiction": 2,
      thriller: 1,
      crime: 2,
      horror: 1,
      documentary: 3,
      animation: 2,
      fantasy: 1,
    },
    usesGenreDiversity: true,
  },
  {
    id: "VISIONARY",
    name: "Visionary",
    genreAffinities: {
      mystery: 1,
      "science-fiction": 3,
      thriller: 1,
      crime: 0,
      horror: 1,
      documentary: 1,
      animation: 3,
      fantasy: 3,
    },
  },
  {
    id: "DARK_OBSERVER",
    name: "Dark Observer",
    genreAffinities: {
      mystery: 2,
      "science-fiction": 1,
      thriller: 3,
      crime: 3,
      horror: 3,
      documentary: 0,
      animation: 0,
      fantasy: 0,
    },
  },
  {
    id: "HEART_COLLECTOR",
    name: "Heart Collector",
    genreAffinities: {
      romance: 3,
      drama: 3,
      family: 2,
      history: 1,
      war: 0,
      action: 0,
      adventure: 1,
      comedy: 2,
    },
  },
  {
    id: "WORLD_EXPLORER",
    name: "World Explorer",
    genreAffinities: {
      romance: 0,
      drama: 2,
      family: 1,
      history: 3,
      war: 2,
      action: 1,
      adventure: 2,
      comedy: 1,
    },
    usesGenreDiversity: true,
  },
  {
    id: "ADVENTURER",
    name: "Adventurer",
    genreAffinities: {
      romance: 0,
      drama: 0,
      family: 1,
      history: 1,
      war: 2,
      action: 3,
      adventure: 3,
      comedy: 1,
    },
  },
  {
    id: "NOSTALGIC_SOUL",
    name: "Nostalgic Soul",
    genreAffinities: {
      romance: 1,
      drama: 2,
      family: 2,
      history: 3,
      war: 2,
      action: 0,
      adventure: 1,
      comedy: 2,
    },
    usesReleaseYear: true,
  },
];

/* =========================================================
   Classification constants
========================================================= */

const MINIMUM_ELIGIBLE_TITLES = 5;

const MEANINGFUL_GENRE_PERCENTAGE = 5;

const MAX_DIVERSITY_BONUS = 10;
const MAX_NOSTALGIA_BONUS = 10;

const SECONDARY_ARCHETYPE_MARGIN = 10;

const LOW_CONFIDENCE_MARGIN = 5;
const MEDIUM_CONFIDENCE_MARGIN = 5;
const HIGH_CONFIDENCE_MARGIN = 10;

const HIGH_CONFIDENCE_TITLES = 20;
const MEDIUM_CONFIDENCE_TITLES = 10;

/* =========================================================
   Public result types
========================================================= */

export type TasteDnaConfidence =
  | "LOW"
  | "MEDIUM"
  | "HIGH";

export interface ArchetypeScore {
  id: ArchetypeId;
  name: string;
  baseScore: number;
  diversityBonus: number;
  nostalgiaBonus: number;
  score: number;
}

export interface ClassifiedArchetype {
  id: ArchetypeId;
  name: string;
  score: number;
  explanation: string;
}

export interface TasteDnaArchetypeResult {
  status: "READY" | "BUILDING_DNA";
  primaryArchetype: ClassifiedArchetype | null;
  secondaryArchetype: {
    id: ArchetypeId;
    name: string;
    score: number;
  } | null;
  confidence: TasteDnaConfidence;
  eligibleTitleCount: number;
  scores: ArchetypeScore[];
}

/* =========================================================
   Eligible title calculation
========================================================= */

/**
 * Eligible evidence consists of distinct watched or rated titles.
 * Reviews and watchlist-only titles do not count.
 */
export function calculateEligibleTitleIds(
  activity: TasteDnaActivityRecords,
): Set<string> {
  const eligibleIds = new Set<string>();

  for (const record of activity.watchHistory) {
    eligibleIds.add(record.mediaItemId);
  }

  for (const record of activity.ratings) {
    eligibleIds.add(record.mediaItemId);
  }

  return eligibleIds;
}

/* =========================================================
   Diversity signal
========================================================= */

function calculateDiversityBonus(
  genreEngagement: GenreEngagement[],
): number {
  if (genreEngagement.length === 0) {
    return 0;
  }

  const totalScore = genreEngagement.reduce(
    (total, genre) => total + genre.score,
    0,
  );

  if (totalScore <= 0) {
    return 0;
  }

  const meaningfulGenreCount = genreEngagement.filter(
    (genre) =>
      (genre.score / totalScore) * 100 >=
      MEANINGFUL_GENRE_PERCENTAGE,
  ).length;

  return Math.min(
    meaningfulGenreCount,
    MAX_DIVERSITY_BONUS,
  );
}

/* =========================================================
   Release-year signal
========================================================= */

function calculateNostalgiaBonus(
  eligibleTitleIds: Set<string>,
  mediaGenres: TasteDnaMediaGenres,
  referenceYear: number,
): number {
  const eligibleMedia = mediaGenres.filter(
    (media) => eligibleTitleIds.has(media.id),
  );

  if (eligibleMedia.length === 0) {
    return 0;
  }

  const knownYears = eligibleMedia
    .map((media) => media.year)
    .filter(
      (year): year is number =>
        year !== null &&
        Number.isInteger(year) &&
        year >= 1800 &&
        year <= referenceYear,
    );

  if (knownYears.length === 0) {
    return 0;
  }

  const olderTitles = knownYears.filter(
    (year) => year <= referenceYear - 10,
  ).length;

  return (
    (olderTitles / knownYears.length) *
    MAX_NOSTALGIA_BONUS
  );
}

/* =========================================================
   Base archetype scoring
========================================================= */

function calculateBaseScore(
  archetype: ArchetypeDefinition,
  genreEngagement: GenreEngagement[],
): number {
  const totalScore = genreEngagement.reduce(
    (total, genre) => total + genre.score,
    0,
  );

  if (totalScore <= 0) {
    return 0;
  }

  const weightedScore = genreEngagement.reduce(
    (total, genre) => {
      const percentage =
        (genre.score / totalScore) * 100;

      const affinity =
        archetype.genreAffinities[genre.slug] ?? 0;

      return total + percentage * (affinity / 3);
    },
    0,
  );

  return weightedScore;
}

/* =========================================================
   Confidence classification
========================================================= */

function calculateConfidence(
  eligibleTitleCount: number,
  scoreMargin: number,
): TasteDnaConfidence {
  if (
    eligibleTitleCount >= HIGH_CONFIDENCE_TITLES &&
    scoreMargin >= HIGH_CONFIDENCE_MARGIN
  ) {
    return "HIGH";
  }

  if (
    eligibleTitleCount >= MEDIUM_CONFIDENCE_TITLES &&
    scoreMargin >= MEDIUM_CONFIDENCE_MARGIN
  ) {
    return "MEDIUM";
  }

  return "LOW";
}

/* =========================================================
   Archetype explanation
========================================================= */

function createExplanation(
  archetype: ArchetypeDefinition,
  genreEngagement: GenreEngagement[],
  diversityBonus: number,
  nostalgiaBonus: number,
): string {
  const totalScore = genreEngagement.reduce(
    (total, genre) => total + genre.score,
    0,
  );

  const strongestGenres = genreEngagement
    .map((genre) => ({
      ...genre,
      percentage:
        totalScore > 0
          ? (genre.score / totalScore) * 100
          : 0,
    }))
    .filter(
      (genre) =>
        (archetype.genreAffinities[genre.slug] ?? 0) > 0,
    )
    .sort((a, b) => {
      if (b.percentage !== a.percentage) {
        return b.percentage - a.percentage;
      }

      return a.slug.localeCompare(b.slug);
    })
    .slice(0, 3)
    .map((genre) => genre.name);

  const reasons: string[] = [];

  if (strongestGenres.length > 0) {
    reasons.push(
      `Strong engagement with ${strongestGenres.join(", ")}`,
    );
  }

  if (diversityBonus > 0) {
    reasons.push(
      `Genre diversity contributed ${diversityBonus} points`,
    );
  }

  if (nostalgiaBonus > 0) {
    reasons.push(
      `Release-year preferences contributed ${nostalgiaBonus.toFixed(1)} points`,
    );
  }

  if (reasons.length === 0) {
    return "Your classification is based on your recorded entertainment activity.";
  }

  return reasons.join(". ") + ".";
}

/* =========================================================
   Main archetype engine
========================================================= */

export function calculateTasteDnaArchetype(
  activity: TasteDnaActivityRecords,
  genreEngagement: GenreEngagement[],
  mediaGenres: TasteDnaMediaGenres,
  referenceYear: number,
): TasteDnaArchetypeResult {
  if (
    !Number.isInteger(referenceYear) ||
    referenceYear < 1800 ||
    referenceYear > 3000
  ) {
    throw new Error("Invalid archetype reference year.");
  }

  const eligibleTitleIds =
    calculateEligibleTitleIds(activity);

  const eligibleTitleCount = eligibleTitleIds.size;

  if (eligibleTitleCount < MINIMUM_ELIGIBLE_TITLES) {
    return {
      status: "BUILDING_DNA",
      primaryArchetype: null,
      secondaryArchetype: null,
      confidence: "LOW",
      eligibleTitleCount,
      scores: [],
    };
  }

  const diversityBonus =
    calculateDiversityBonus(genreEngagement);

  const nostalgiaBonus = calculateNostalgiaBonus(
    eligibleTitleIds,
    mediaGenres,
    referenceYear,
  );

  const scores: ArchetypeScore[] = ARCHETYPES.map(
    (archetype) => {
      const baseScore = calculateBaseScore(
        archetype,
        genreEngagement,
      );

      const archetypeDiversityBonus =
        archetype.usesGenreDiversity
          ? diversityBonus
          : 0;

      const archetypeNostalgiaBonus =
        archetype.usesReleaseYear
          ? nostalgiaBonus
          : 0;

      const score = Math.min(
        baseScore +
          archetypeDiversityBonus +
          archetypeNostalgiaBonus,
        100,
      );

      return {
        id: archetype.id,
        name: archetype.name,
        baseScore,
        diversityBonus: archetypeDiversityBonus,
        nostalgiaBonus: archetypeNostalgiaBonus,
        score,
      };
    },
  );

  // Alphabetical ID is the deterministic tie-breaker.
  scores.sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score;
    }

    return a.id.localeCompare(b.id);
  });

  const primary = scores[0];
  const runnerUp = scores[1];

  const scoreMargin = primary.score - runnerUp.score;

  const secondary =
    scoreMargin <= SECONDARY_ARCHETYPE_MARGIN
      ? runnerUp
      : null;

  const definition = ARCHETYPES.find(
    (item) => item.id === primary.id,
  );

  if (!definition) {
    throw new Error("Primary archetype definition not found.");
  }

  return {
    status: "READY",
    primaryArchetype: {
      id: primary.id,
      name: primary.name,
      score: primary.score,
      explanation: createExplanation(
        definition,
        genreEngagement,
        primary.diversityBonus,
        primary.nostalgiaBonus,
      ),
    },
    secondaryArchetype: secondary
      ? {
          id: secondary.id,
          name: secondary.name,
          score: secondary.score,
        }
      : null,
    confidence: calculateConfidence(
      eligibleTitleCount,
      scoreMargin,
    ),
    eligibleTitleCount,
    scores,
  };
}
