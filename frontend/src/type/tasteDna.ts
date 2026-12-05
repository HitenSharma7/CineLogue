
export type TasteDnaStatus = 'READY' | 'BUILDING_DNA';

export type TasteDnaConfidence = 'LOW' | 'MEDIUM' | 'HIGH';

export type TasteDnaArchetypeId =
  | 'MIND_BENDER'
  | 'CINEPHILE'
  | 'VISIONARY'
  | 'DARK_OBSERVER'
  | 'HEART_COLLECTOR'
  | 'WORLD_EXPLORER'
  | 'ADVENTURER'
  | 'NOSTALGIC_SOUL';

export type RatingPersonalityId =
  | 'GENEROUS_RATER'
  | 'BALANCED_CRITIC'
  | 'HARSH_CRITIC'
  | 'SELECTIVE_VIEWER';

export interface TasteDnaProfileIdentity {
  userId: string;
  username: string;
  tasteDnaPublic: boolean;
}

export interface ClassifiedArchetype {
  id: TasteDnaArchetypeId;
  name: string;
  score: number;
  explanation: string;
}

export interface SecondaryArchetype {
  id: TasteDnaArchetypeId;
  name: string;
  score: number;
}

export interface TasteDnaArchetype {
  primaryArchetype: ClassifiedArchetype | null;
  secondaryArchetype: SecondaryArchetype | null;
  confidence: TasteDnaConfidence;
  eligibleTitleCount: number;
}

export interface TasteDnaRatingPersonality {
  status: 'READY' | 'BUILDING_PROFILE';
  personality: RatingPersonalityId | null;
  averageRating: number | null;
  ratedTitles: number;
  watchedTitles: number;
  ratingCoveragePercentage: number;
  explanation: string;
}

export interface GenrePreference {
  genreId: string;
  name: string;
  slug: string;
  score: number;
  percentage: number;
}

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

export interface TasteDnaProfile {
  profile: TasteDnaProfileIdentity;
  status: TasteDnaStatus;
  archetype: TasteDnaArchetype;
  ratingPersonality: TasteDnaRatingPersonality;
  genrePreferences: GenrePreference[];
  statistics: TasteDnaStatistics;
}

export type TasteDnaStats = TasteDnaStatistics;

export interface UpdateTasteDnaPrivacyInput {
  tasteDnaPublic: boolean;
}

export interface UpdateTasteDnaPrivacyResult {
  tasteDnaPublic: boolean;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
}
