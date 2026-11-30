import { traktGet } from "./trakt.client";

export type TraktMediaType = "movie" | "show";

export interface TraktListItem<T = unknown> {
  watchers?: number;
  list?: T;
  movie?: T;
  show?: T;
}

export interface TraktPage<T> {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    pageCount: number | null;
    itemCount: number | null;
  };
}

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

function normalizePage(value: number | undefined): number {
  return Number.isInteger(value) && value! >= 1 ? value! : 1;
}

function normalizeLimit(value: number | undefined): number {
  if (!Number.isInteger(value) || value! < 1) return DEFAULT_LIMIT;
  return Math.min(value!, MAX_LIMIT);
}

function readHeaderInt(headers: Headers, name: string): number | null {
  const value = headers.get(name);
  if (!value || !/^\d+$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

async function getList<T>(
  endpoint: string,
  options: { page?: number; limit?: number } = {},
): Promise<TraktPage<T>> {
  const page = normalizePage(options.page);
  const limit = normalizeLimit(options.limit);

  const result = await traktGet<T[]>(endpoint, { page, limit });

  if (!result.found) {
    return {
      items: [],
      pagination: { page, limit, pageCount: null, itemCount: null },
    };
  }

  const { data, headers } = result.response;

  if (!Array.isArray(data)) {
    throw new Error(`Trakt returned a non-array response for ${endpoint}`);
  }

  return {
    items: data,
    pagination: {
      page: readHeaderInt(headers, "X-Pagination-Page") ?? page,
      limit: readHeaderInt(headers, "X-Pagination-Limit") ?? limit,
      pageCount: readHeaderInt(headers, "X-Pagination-Page-Count"),
      itemCount: readHeaderInt(headers, "X-Pagination-Item-Count"),
    },
  };
}

export const traktDiscoveryService = {
  trendingMovies(options?: { page?: number; limit?: number }) {
    return getList<TraktListItem>("/movies/trending", options);
  },

  trendingShows(options?: { page?: number; limit?: number }) {
    return getList<TraktListItem>("/shows/trending", options);
  },

  popularMovies(options?: { page?: number; limit?: number }) {
    return getList<unknown>("/movies/popular", options);
  },

  popularShows(options?: { page?: number; limit?: number }) {
    return getList<unknown>("/shows/popular", options);
  },

  anticipatedMovies(options?: { page?: number; limit?: number }) {
    return getList<TraktListItem>("/movies/anticipated", options);
  },

  anticipatedShows(options?: { page?: number; limit?: number }) {
    return getList<TraktListItem>("/shows/anticipated", options);
  },
} as const;
