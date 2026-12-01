
import { traktGet } from "./trakt.client";
import { AppError } from "../../utils/AppError";
import type { TraktGetResult } from "./trakt.types";

export type TraktTitleType = "movie" | "show";

export type TraktExtendedOption = "full" | "full,images";

export interface TraktTitleDetailsOptions {
  extended?: TraktExtendedOption;
}

/* ---------- Trakt IDs ---------- */

export interface TraktIds {
  trakt?: number;
  slug?: string;
  imdb?: string;
  tmdb?: number;
}

/* ---------- Images ---------- */

export interface TraktImages {
  poster?: unknown;
  posters?: unknown;
  fanart?: unknown;
  background?: unknown;
  backdrop?: unknown;
  [key: string]: unknown;
}

/* ---------- Shared title fields ---------- */

export interface TraktTitleBase {
  title: string;
  year?: number | null;
  ids: TraktIds;
  images?: TraktImages | null;
}

/* ---------- Movie response ---------- */

export interface TraktMovieDetails extends TraktTitleBase {
  released?: string | null;
  runtime?: number | null;
  rating?: number | null;
  votes?: number | null;
  genres?: string[];
  certification?: string | null;
  overview?: string | null;
  tagline?: string | null;
  trailer?: string | null;
  homepage?: string | null;
  status?: string | null;
  language?: string | null;
  country?: string | null;
  updated_at?: string | null;
}

/* ---------- Show response ---------- */

export interface TraktShowDetails extends TraktTitleBase {
  aired?: string | null;
  runtime?: number | null;
  rating?: number | null;
  votes?: number | null;
  genres?: string[];
  certification?: string | null;
  overview?: string | null;
  tagline?: string | null;
  trailer?: string | null;
  homepage?: string | null;
  status?: string | null;
  network?: string | null;
  country?: string | null;
  language?: string | null;
  updated_at?: string | null;
}

/* ---------- Credits ---------- */

export interface TraktPerson {
  name: string;
  ids?: {
    trakt?: number;
    slug?: string;
    imdb?: string;
    tmdb?: number;
  };
}

export interface TraktCastMember {
  character?: string;
  characters?: string[];
  person: TraktPerson;
}

export interface TraktCrewMember {
  job?: string;
  jobs?: string[];
  department?: string;
  person: TraktPerson;
}

export interface TraktCreditsResponse {
  cast?: TraktCastMember[];
  crew?: Record<string, TraktCrewMember[]>;
}

/* ---------- Validation ---------- */

/**
 * Trakt supports identifiers such as:
 * - Trakt numeric IDs
 * - IMDb IDs (tt1234567)
 * - TMDB numeric IDs
 * - Trakt slugs
 *
 * We intentionally reject URL/path syntax because this value
 * must be a single provider identifier—not a route.
 */
function validateTitleId(id: string): string {
  if (typeof id !== "string") {
    throw new AppError(
      400,
      "INVALID_TITLE_ID",
      "A valid movie or show identifier is required.",
    );
  }

  const normalized = id.trim();

  if (
    !normalized ||
    normalized.length > 100 ||
    /\s/.test(normalized) ||
    /[\/\\?#%]/.test(normalized) ||
    !/^[a-zA-Z0-9._-]+$/.test(normalized)
  ) {
    throw new AppError(
      400,
      "INVALID_TITLE_ID",
      "A valid movie or show identifier is required.",
    );
  }

  return normalized;
}

/* ---------- Provider helpers ---------- */

function getExtended(
  options: TraktTitleDetailsOptions,
): TraktExtendedOption {
  // Images are requested by default for movie/show details.
  return options.extended ?? "full,images";
}

function getDetails<T>(
  type: TraktTitleType,
  id: string,
  options: TraktTitleDetailsOptions = {},
): Promise<TraktGetResult<T>> {
  const safeId = validateTitleId(id);

  return traktGet<T>(
    `/${type === "movie" ? "movies" : "shows"}/${encodeURIComponent(safeId)}`,
    {
      extended: getExtended(options),
    },
  );
}

function getCredits(
  type: TraktTitleType,
  id: string,
): Promise<TraktGetResult<TraktCreditsResponse>> {
  const safeId = validateTitleId(id);

  return traktGet<TraktCreditsResponse>(
    `/${type === "movie" ? "movies" : "shows"}/${encodeURIComponent(safeId)}/people`,
    {
      extended: "full",
    },
  );
}

/* ---------- Public service ---------- */

export const traktDetailsService = {
  movie(
    id: string,
    options: TraktTitleDetailsOptions = {},
  ) {
    return getDetails<TraktMovieDetails>("movie", id, options);
  },

  show(
    id: string,
    options: TraktTitleDetailsOptions = {},
  ) {
    return getDetails<TraktShowDetails>("show", id, options);
  },

  movieCredits(id: string) {
    return getCredits("movie", id);
  },

  showCredits(id: string) {
    return getCredits("show", id);
  },
} as const;
