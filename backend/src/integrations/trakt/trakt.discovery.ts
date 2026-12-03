
import { traktGet } from "./trakt.client";
import { AppError } from "../../utils/AppError";

/* ---------- Types ---------- */

export type TraktMediaType = "movie" | "show";

export interface TraktIds {
  trakt?: number;
  slug?: string;
  imdb?: string;
  tmdb?: number;
}

export interface TraktMedia {
  title: string;
  year?: number | null;
  ids: TraktIds;
  [key: string]: unknown;
}

/**
 * Trending and anticipated responses wrap the media object
 * and include a ranking signal.
 */
export interface TraktRankedListItem<TMedia extends TraktMedia> {
  watchers?: number;
  list_count?: number;
  movie?: TMedia;
  show?: TMedia;
}

/**
 * Popular endpoints return media objects directly.
 */
export type TraktPopularItem = TraktMedia;

export interface TraktPage<T> {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    pageCount: number | null;
    itemCount: number | null;
  };
}

export interface TraktPaginationOptions {
  page?: number;
  limit?: number;
  languages?: string;
  countries?: string;
  genres?: string;
}

/* ---------- Constants ---------- */

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;
const MAX_PAGE = 10_000;

/* ---------- Validation ---------- */

function normalizePage(value?: number): number {
  if (value === undefined) return DEFAULT_PAGE;

  if (
    !Number.isSafeInteger(value) ||
    value < 1 ||
    value > MAX_PAGE
  ) {
    throw new AppError(
      400,
      "INVALID_PAGE",
      `Page must be between 1 and ${MAX_PAGE}.`,
    );
  }

  return value;
}

function normalizeLimit(value?: number): number {
  if (value === undefined) return DEFAULT_LIMIT;

  if (!Number.isSafeInteger(value) || value < 1) {
    throw new AppError(
      400,
      "INVALID_LIMIT",
      "Limit must be a positive integer.",
    );
  }

  return Math.min(value, MAX_LIMIT);
}

/* ---------- Response readers ---------- */

function readHeaderInt(
  headers: Headers,
  name: string,
): number | null {
  const value = headers.get(name);

  if (!value || !/^\d+$/.test(value)) {
    return null;
  }

  const parsed = Number(value);

  return Number.isSafeInteger(parsed)
    ? parsed
    : null;
}

function isRecord(
  value: unknown,
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function isValidMediaObject(
  value: unknown,
): value is TraktMedia {
  if (!isRecord(value)) return false;

  if (
    typeof value.title !== "string" ||
    !value.title.trim()
  ) {
    return false;
  }

  if (!isRecord(value.ids)) {
    return false;
  }

  const ids = value.ids;

  return (
    (typeof ids.trakt === "number" &&
      Number.isSafeInteger(ids.trakt) &&
      ids.trakt > 0) ||
    (typeof ids.imdb === "string" &&
      /^tt\d+$/.test(ids.imdb)) ||
    (typeof ids.tmdb === "number" &&
      Number.isSafeInteger(ids.tmdb) &&
      ids.tmdb > 0)
  );
}

function isValidListItem(
  value: unknown,
): value is TraktRankedListItem<TraktMedia> | TraktMedia {
  if (!isRecord(value)) return false;

  // Trending / anticipated wrapper
  if ("movie" in value || "show" in value) {
    const media = value.movie ?? value.show;

    return isValidMediaObject(media);
  }

  // Popular endpoint direct media object
  return isValidMediaObject(value);
}

function readPagination(
  headers: Headers,
  requestedPage: number,
  requestedLimit: number,
) {
  const page =
    readHeaderInt(headers, "X-Pagination-Page") ??
    requestedPage;

  const limit =
    readHeaderInt(headers, "X-Pagination-Limit") ??
    requestedLimit;

  const pageCount = readHeaderInt(
    headers,
    "X-Pagination-Page-Count",
  );

  const itemCount = readHeaderInt(
    headers,
    "X-Pagination-Item-Count",
  );

  return {
    page,
    limit,
    pageCount,
    itemCount,
  };
}

/* ---------- Shared list fetcher ---------- */

async function getList<T>(
  endpoint: string,
  options: TraktPaginationOptions = {},
): Promise<TraktPage<T>> {
  const page = normalizePage(options.page);
  const limit = normalizeLimit(options.limit);

  const result = await traktGet<unknown>(
    endpoint,
    {
      page,
      limit,
      extended: "images",
      languages: options.languages,
      countries: options.countries,
      genres: options.genres,
    },
  );

  if (!result.found) {
    return {
      items: [],
      pagination: {
        page,
        limit,
        pageCount: null,
        itemCount: null,
      },
    };
  }

  const { data, headers } = result.response;

  if (!Array.isArray(data)) {
    console.error(
      `[trakt] invalid discovery response shape on ${endpoint}`,
    );

    throw new AppError(
      502,
      "PROVIDER_BAD_RESPONSE",
      "The movie data service returned an unexpected response.",
    );
  }

  const items: T[] = [];

  for (const item of data) {
    if (!isValidListItem(item)) {
      console.error(
        `[trakt] malformed discovery item on ${endpoint}`,
      );

      throw new AppError(
        502,
        "PROVIDER_BAD_RESPONSE",
        "The movie data service returned an unexpected response.",
      );
    }

    items.push(item as T);
  }

  return {
    items,
    pagination: readPagination(
      headers,
      page,
      limit,
    ),
  };
}

/* ---------- Discovery endpoints ---------- */

export const traktDiscoveryService = {
  trendingMovies(options?: TraktPaginationOptions) {
    return getList<TraktRankedListItem<TraktMedia>>(
      "/movies/trending",
      options,
    );
  },

  trendingShows(options?: TraktPaginationOptions) {
    return getList<TraktRankedListItem<TraktMedia>>(
      "/shows/trending",
      options,
    );
  },

  popularMovies(options?: TraktPaginationOptions) {
    return getList<TraktPopularItem>(
      "/movies/popular",
      options,
    );
  },

  popularShows(options?: TraktPaginationOptions) {
    return getList<TraktPopularItem>(
      "/shows/popular",
      options,
    );
  },

  anticipatedMovies(options?: TraktPaginationOptions) {
    return getList<TraktRankedListItem<TraktMedia>>(
      "/movies/anticipated",
      options,
    );
  },

  anticipatedShows(options?: TraktPaginationOptions) {
    return getList<TraktRankedListItem<TraktMedia>>(
      "/shows/anticipated",
      options,
    );
  },
} as const;
