
import type {
  GenrePreference,
  TasteDnaStatistics,
} from "./taste-dna.calculator";

import type {
  TasteDnaArchetypeResult,
} from "./taste-dna.archetype";

import type {
  TasteDnaRatingPersonalityResult,
} from "./taste-dna.personality";

/**
 * User identity and Taste DNA visibility.
 */
export interface TasteDnaProfileIdentity {
  userId: string;
  username: string;
  tasteDnaPublic: boolean;
}

/**
 * Archetype information exposed through the API.
 * Internal scoring details are intentionally excluded.
 */
export type TasteDnaProfileArchetype = Omit<
  TasteDnaArchetypeResult,
  "scores" | "status"
>;

/**
 * Complete Taste DNA profile.
 */
export interface TasteDnaProfile {
  profile: TasteDnaProfileIdentity;
  status: TasteDnaArchetypeResult["status"];
  archetype: TasteDnaProfileArchetype;
  ratingPersonality: TasteDnaRatingPersonalityResult;
  genrePreferences: GenrePreference[];
  statistics: TasteDnaStatistics;
}

/**
 * Statistics endpoint response data.
 */
export type TasteDnaStats = TasteDnaStatistics;

/**
 * Privacy update request.
 */
export interface UpdateTasteDnaPrivacyInput {
  tasteDnaPublic: boolean;
}

/**
 * Privacy update response data.
 */
export interface UpdateTasteDnaPrivacyResult {
  tasteDnaPublic: boolean;
}

/**
 * Standard successful API response envelope.
 */
export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
}
