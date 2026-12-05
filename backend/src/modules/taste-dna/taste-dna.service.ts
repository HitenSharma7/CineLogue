
import { AppError } from "../../utils/AppError";

import { tasteDnaRepository } from "./taste-dna.repository";

import { calculateTasteDna } from "./taste-dna.calculator";
import { calculateTasteDnaArchetype } from "./taste-dna.archetype";
import { calculateRatingPersonality } from "./taste-dna.personality";

import type {
  TasteDnaUserRecord,
} from "./taste-dna.repository";

import type {
  TasteDnaProfile,
  TasteDnaStats,
  UpdateTasteDnaPrivacyResult,
} from "./taste-dna.types";

/* =========================================================
   Build complete Taste DNA profile
========================================================= */

async function buildTasteDnaProfile(
  user: TasteDnaUserRecord,
): Promise<TasteDnaProfile> {
  const activity =
    await tasteDnaRepository.findActivityRecords(user.id);

  const mediaItemIds = Array.from(
    new Set([
      ...activity.watchHistory.map((record) => record.mediaItemId),
      ...activity.ratings.map((record) => record.mediaItemId),
      ...activity.reviews.map((record) => record.mediaItemId),
      ...activity.activeWatchlist.map((record) => record.mediaItemId),
    ]),
  );

  const [mediaGenres, statisticsRecords] = await Promise.all([
    tasteDnaRepository.findMediaGenres(mediaItemIds),
    tasteDnaRepository.findStatisticsRecords(user.id),
  ]);

  const calculation = calculateTasteDna(
    activity,
    mediaGenres,
    statisticsRecords,
  );

  const archetypeResult = calculateTasteDnaArchetype(
    activity,
    calculation.genreEngagement,
    mediaGenres,
    new Date().getFullYear(),
  );

  const ratingPersonality =
    calculateRatingPersonality(activity);

  const {
    status,
    scores: _internalScores,
    ...archetype
  } = archetypeResult;

  return {
    profile: {
      userId: user.id,
      username: user.username,
      tasteDnaPublic: user.tasteDnaPublic,
    },
    status,
    archetype,
    ratingPersonality,
    genrePreferences: calculation.genrePreferences,
    statistics: calculation.statistics,
  };
}

/* =========================================================
   Fetch authenticated user's Taste DNA
========================================================= */

export async function fetchMyTasteDnaProfile(
  userId: string,
): Promise<TasteDnaProfile> {
  const user = await tasteDnaRepository.findUserById(userId);

  if (!user) {
    throw new AppError(
      404,
      "USER_NOT_FOUND",
      "User not found.",
    );
  }

  return buildTasteDnaProfile(user);
}

/* =========================================================
   Fetch authenticated user's statistics
========================================================= */

export async function fetchMyTasteDnaStats(
  userId: string,
): Promise<TasteDnaStats> {
  const profile = await fetchMyTasteDnaProfile(userId);

  return profile.statistics;
}

/* =========================================================
   Fetch another user's public Taste DNA
========================================================= */

export async function fetchPublicTasteDnaProfile(
  username: string,
  currentUserId: string | null,
): Promise<TasteDnaProfile> {
  const user =
    await tasteDnaRepository.findUserByUsername(username);

  if (!user) {
    throw new AppError(
      404,
      "TASTE_DNA_NOT_FOUND",
      "Taste DNA profile not found.",
    );
  }

  const isOwner = currentUserId === user.id;

  if (!user.tasteDnaPublic && !isOwner) {
    throw new AppError(
      404,
      "TASTE_DNA_NOT_FOUND",
      "Taste DNA profile not found.",
    );
  }

  return buildTasteDnaProfile(user);
}

/* =========================================================
   Update Taste DNA privacy
========================================================= */

export async function updateTasteDnaPrivacy(
  userId: string,
  tasteDnaPublic: boolean,
): Promise<UpdateTasteDnaPrivacyResult> {
  const user = await tasteDnaRepository.updateTasteDnaPrivacy(
    userId,
    tasteDnaPublic,
  );

  return user;
}
