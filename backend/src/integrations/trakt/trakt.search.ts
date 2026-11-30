import { traktGet } from "./trakt.client";
import type { TraktPage } from "./trakt.discovery";

export type TraktSearchType = "movie" | "show" | "person";

export interface TraktSearchOptions {
  query: string;
  type?: TraktSearchType;
  page?: number;
  limit?: number;
  year?: number;
}

export interface TraktIds {
  trakt?: number;
  slug?: string;
  imdb?: string;
  tmdb?: number;
  tvdb?: number;
  wikidata?: string;
}

export interface TraktMovieSearchItem {
  title: string;
  year?: number | null;
  ids: TraktIds;
}

export interface TraktShowSearchItem {
  title: string;
  year?: number | null;
  ids: TraktIds;
}

export interface TraktPersonSearchItem {
  name: string;
  ids: TraktIds;
}

export type TraktSearchItem =
  | TraktMovieSearchItem
  | TraktShowSearchItem
  | TraktPersonSearchItem;

export interface TraktSearchResult {
  type: TraktSearchType;
  score: number | null;
  item: TraktSearchItem;
}

interface RawSearchEntry {
  score?: unknown;
  movie?: unknown;
  show?: unknown;
  person?: unknown;
}

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;
const MAX_QUERY_LENGTH = 200;
const MAX_PAGE = 10_000;

class TraktSearchError extends Error {
  readonly code = "TRAKT_SEARCH_INVALID_RESPONSE";
  readonly statusCode = 502;

  constructor(message: string) {
    super(message);
    this.name = "TraktSearchError";
  }
}

function normalizeQuery(query: string): string {
  const normalized = query.trim();

  if (normalized.length < 2) {
    return "";
  }

  if (normalized.length > MAX_QUERY_LENGTH) {
    throw new Error(
      `Search query cannot exceed ${MAX_QUERY_LENGTH} characters`,
    );
  }

  return normalized;
}

function normalizePage(value?: number): number {
  if (value === undefined) return 1;

  if (!Number.isInteger(value) || value < 1 || value > MAX_PAGE) {
    throw new Error(`Page must be an integer between 1 and ${MAX_PAGE}`);
  }

  return value;
}

function normalizeLimit(value?: number): number {
  if (value === undefined) return DEFAULT_LIMIT;

  if (!Number.isInteger(value) || value < 1) {
    throw new Error("Limit must be a positive integer");
  }

  return Math.min(value, MAX_LIMIT);
}

function normalizeYear(value?: number): number | undefined {
  if (value === undefined) return undefined;

  if (!Number.isInteger(value) || value < 1800 || value > 2100) {
    throw new Error("Year must be a valid integer between 1800 and 2100");
  }

  return value;
}

function readHeaderInt(headers: Headers, name: string): number | null {
  const value = headers.get(name);

  if (!value || !/^\d+$/.test(value)) {
    return null;
  }

  const parsed = Number(value);

  return Number.isSafeInteger(parsed) ? parsed : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidIds(value: unknown): value is TraktIds {
  if (!isRecord(value)) return false;

  const hasTraktId =
    typeof value.trakt === "number" &&
    Number.isSafeInteger(value.trakt) &&
    value.trakt > 0;

  const hasSlug =
    typeof value.slug === "string" && value.slug.trim().length > 0;

  const hasExternalId =
    (typeof value.imdb === "string" && value.imdb.trim().length > 0) ||
    (typeof value.tmdb === "number" &&
      Number.isSafeInteger(value.tmdb) &&
      value.tmdb > 0) ||
    (typeof value.tvdb === "number" &&
      Number.isSafeInteger(value.tvdb) &&
      value.tvdb > 0) ||
    (typeof value.wikidata === "string" &&
      value.wikidata.trim().length > 0);

  return hasTraktId || hasSlug || hasExternalId;
}

function validateMovie(value: unknown): TraktMovieSearchItem {
  if (!isRecord(value)) {
    throw new TraktSearchError("Trakt returned an invalid movie search item");
  }

  if (typeof value.title !== "string" || value.title.trim().length === 0) {
    throw new TraktSearchError("Trakt movie search item has no valid title");
  }

  if (!isValidIds(value.ids)) {
    throw new TraktSearchError("Trakt movie search item has invalid IDs");
  }

  const year =
    value.year === null ||
    value.year === undefined ||
    (typeof value.year === "number" && Number.isInteger(value.year))
      ? (value.year as number | null | undefined)
      : undefined;

  return {
    title: value.title.trim(),
    year,
    ids: value.ids,
  };
}

function validateShow(value: unknown): TraktShowSearchItem {
  if (!isRecord(value)) {
    throw new TraktSearchError("Trakt returned an invalid show search item");
  }

  if (typeof value.title !== "string" || value.title.trim().length === 0) {
    throw new TraktSearchError("Trakt show search item has no valid title");
  }

  if (!isValidIds(value.ids)) {
    throw new TraktSearchError("Trakt show search item has invalid IDs");
  }

  const year =
    value.year === null ||
    value.year === undefined ||
    (typeof value.year === "number" && Number.isInteger(value.year))
      ? (value.year as number | null | undefined)
      : undefined;

  return {
    title: value.title.trim(),
    year,
    ids: value.ids,
  };
}

function validatePerson(value: unknown): TraktPersonSearchItem {
  if (!isRecord(value)) {
    throw new TraktSearchError("Trakt returned an invalid person search item");
  }

  if (typeof value.name !== "string" || value.name.trim().length === 0) {
    throw new TraktSearchError("Trakt person search item has no valid name");
  }

  if (!isValidIds(value.ids)) {
    throw new TraktSearchError("Trakt person search item has invalid IDs");
  }

  return {
    name: value.name.trim(),
    ids: value.ids,
  };
}

function validateSearchEntry(
  entry: unknown,
  type: TraktSearchType,
): TraktSearchResult {
  if (!isRecord(entry)) {
    throw new TraktSearchError("Trakt returned an invalid search entry");
  }

  const score =
    typeof entry.score === "number" && Number.isFinite(entry.score)
      ? entry.score
      : null;

  switch (type) {
    case "movie":
      return {
        type,
        score,
        item: validateMovie(entry.movie),
      };

    case "show":
      return {
        type,
        score,
        item: validateShow(entry.show),
      };

    case "person":
      return {
        type,
        score,
        item: validatePerson(entry.person),
      };
  }
}

async function searchOneType(
  type: TraktSearchType,
  options: TraktSearchOptions,
): Promise<TraktPage<TraktSearchResult>> {
  const query = normalizeQuery(options.query);
  const page = normalizePage(options.page);
  const limit = normalizeLimit(options.limit);
  const year = normalizeYear(options.year);

  const result = await traktGet<unknown>("/search/" + type, {
    query,
    page,
    limit,
    year,
  });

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
    throw new TraktSearchError(
      `Trakt returned a non-array response for search/${type}`,
    );
  }

  const items = data.map((entry) => validateSearchEntry(entry, type));

  return {
    items,
    pagination: {
      page: readHeaderInt(headers, "X-Pagination-Page") ?? page,
      limit: readHeaderInt(headers, "X-Pagination-Limit") ?? limit,
      pageCount: readHeaderInt(headers, "X-Pagination-Page-Count"),
      itemCount: readHeaderInt(headers, "X-Pagination-Item-Count"),
    },
  };
}

export const traktSearchService = {
  async search(
    options: TraktSearchOptions,
  ): Promise<TraktPage<TraktSearchResult>> {
    const query = normalizeQuery(options.query);
    const page = normalizePage(options.page);
    const limit = normalizeLimit(options.limit);
    const year = normalizeYear(options.year);

    if (!query) {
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

    if (options.type) {
      return searchOneType(options.type, {
        ...options,
        query,
        page,
        limit,
        year,
      });
    }

    const [movies, shows] = await Promise.all([
      searchOneType("movie", { ...options, query, page, limit, year }),
      searchOneType("show", { ...options, query, page, limit, year }),
    ]);

    return {
      items: [...movies.items, ...shows.items],
      pagination: {
        page: movies.pagination.page,
        limit: movies.pagination.limit,
        pageCount: null,
        itemCount:
          movies.pagination.itemCount === null ||
          shows.pagination.itemCount === null
            ? null
            : movies.pagination.itemCount + shows.pagination.itemCount,
      },
    };
  },
} as const;