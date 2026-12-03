import { traktGet } from "./trakt.client";
import type { TraktPage } from "./trakt.discovery";
import { AppError } from "../../utils/AppError";

export type TraktSearchType = "movie" | "show" | "person";

export interface TraktSearchOptions {
  query: string;
  type?: TraktSearchType;
  page?: number;
  limit?: number;
  year?: number;
}

export type TraktExternalIdType = "imdb" | "tmdb";

export interface TraktIdLookupOptions {
  id: string;
  idType: TraktExternalIdType;
  type?: "movie" | "show";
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
  images?: unknown;
}

export interface TraktShowSearchItem {
  title: string;
  year?: number | null;
  ids: TraktIds;
  images?: unknown;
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

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;
const MAX_QUERY_LENGTH = 200;
const MAX_PAGE = 10_000;

function badRequest(
  code: string,
  message: string,
): AppError {
  return new AppError(400, code, message);
}

function badProviderResponse(): AppError {
  return new AppError(
    502,
    "PROVIDER_BAD_RESPONSE",
    "The movie data service returned an unexpected response.",
  );
}

/* ---------- Input normalization ---------- */

function normalizeQuery(query: string): string {
  const normalized = query.trim();

  if (normalized.length > MAX_QUERY_LENGTH) {
    throw badRequest(
      "INVALID_SEARCH_QUERY",
      `Search query cannot exceed ${MAX_QUERY_LENGTH} characters.`,
    );
  }

  // Queries shorter than 2 characters are treated as empty searches.
  if (normalized.length < 2) {
    return "";
  }

  return normalized;
}

function normalizePage(value?: number): number {
  if (value === undefined) return 1;

  if (
    !Number.isSafeInteger(value) ||
    value < 1 ||
    value > MAX_PAGE
  ) {
    throw badRequest(
      "INVALID_PAGE",
      `Page must be an integer between 1 and ${MAX_PAGE}.`,
    );
  }

  return value;
}

function normalizeLimit(value?: number): number {
  if (value === undefined) return DEFAULT_LIMIT;

  if (!Number.isSafeInteger(value) || value < 1) {
    throw badRequest(
      "INVALID_LIMIT",
      "Limit must be a positive integer.",
    );
  }

  return Math.min(value, MAX_LIMIT);
}

function normalizeYear(value?: number): number | undefined {
  if (value === undefined) return undefined;

  if (
    !Number.isSafeInteger(value) ||
    value < 1800 ||
    value > 2100
  ) {
    throw badRequest(
      "INVALID_YEAR",
      "Year must be a valid integer between 1800 and 2100.",
    );
  }

  return value;
}

/* ---------- Response helpers ---------- */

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

/* ---------- ID normalization ---------- */

function isPositiveSafeInteger(
  value: unknown,
): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value > 0
  );
}

function normalizeIds(value: unknown): TraktIds | null {
  if (!isRecord(value)) return null;

  const ids: TraktIds = {};

  if (isPositiveSafeInteger(value.trakt)) {
    ids.trakt = value.trakt;
  }

  if (
    typeof value.slug === "string" &&
    value.slug.trim()
  ) {
    ids.slug = value.slug.trim();
  }

  if (
    typeof value.imdb === "string" &&
    /^tt\d{7,10}$/.test(value.imdb)
  ) {
    ids.imdb = value.imdb;
  }

  if (isPositiveSafeInteger(value.tmdb)) {
    ids.tmdb = value.tmdb;
  }

  if (isPositiveSafeInteger(value.tvdb)) {
    ids.tvdb = value.tvdb;
  }

  if (
    typeof value.wikidata === "string" &&
    value.wikidata.trim()
  ) {
    ids.wikidata = value.wikidata.trim();
  }

  return Object.keys(ids).length > 0 ? ids : null;
}

/* ---------- Item validation ---------- */

function normalizeYearValue(
  value: unknown,
): number | null | undefined {
  if (value === null || value === undefined) {
    return value;
  }

  if (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1800 &&
    value <= 2100
  ) {
    return value;
  }

  return undefined;
}

function validateMovie(
  value: unknown,
): TraktMovieSearchItem {
  if (!isRecord(value)) {
    throw badProviderResponse();
  }

  if (
    typeof value.title !== "string" ||
    !value.title.trim()
  ) {
    throw badProviderResponse();
  }

  const ids = normalizeIds(value.ids);

  if (!ids) {
    throw badProviderResponse();
  }

  const year = normalizeYearValue(value.year);

  return {
    title: value.title.trim(),
    ...(year !== undefined ? { year } : {}),
    ids,
    ...(value.images !== undefined ? { images: value.images } : {}),
  };
}

function validateShow(
  value: unknown,
): TraktShowSearchItem {
  if (!isRecord(value)) {
    throw badProviderResponse();
  }

  if (
    typeof value.title !== "string" ||
    !value.title.trim()
  ) {
    throw badProviderResponse();
  }

  const ids = normalizeIds(value.ids);

  if (!ids) {
    throw badProviderResponse();
  }

  const year = normalizeYearValue(value.year);

  return {
    title: value.title.trim(),
    ...(year !== undefined ? { year } : {}),
    ids,
    ...(value.images !== undefined ? { images: value.images } : {}),
  };
}

function validatePerson(
  value: unknown,
): TraktPersonSearchItem {
  if (!isRecord(value)) {
    throw badProviderResponse();
  }

  if (
    typeof value.name !== "string" ||
    !value.name.trim()
  ) {
    throw badProviderResponse();
  }

  const ids = normalizeIds(value.ids);

  if (!ids) {
    throw badProviderResponse();
  }

  return {
    name: value.name.trim(),
    ids,
  };
}

/* ---------- Search entry validation ---------- */

function validateSearchEntry(
  entry: unknown,
  type: TraktSearchType,
): TraktSearchResult {
  if (!isRecord(entry)) {
    throw badProviderResponse();
  }

  const score =
    typeof entry.score === "number" &&
    Number.isFinite(entry.score)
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

/* ---------- Pagination ---------- */

function readPagination(
  headers: Headers,
  requestedPage: number,
  requestedLimit: number,
) {
  return {
    page:
      readHeaderInt(headers, "X-Pagination-Page") ??
      requestedPage,

    limit:
      readHeaderInt(headers, "X-Pagination-Limit") ??
      requestedLimit,

    pageCount: readHeaderInt(
      headers,
      "X-Pagination-Page-Count",
    ),

    itemCount: readHeaderInt(
      headers,
      "X-Pagination-Item-Count",
    ),
  };
}

/* ---------- Single-type search ---------- */

async function searchOneType(
  type: TraktSearchType,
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

  const result = await traktGet<unknown>(
    `/search/${type}`,
    {
      query,
      page,
      limit,
      year,
      extended: "images",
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
    throw badProviderResponse();
  }

  const items: TraktSearchResult[] = [];

  for (const entry of data) {
    try {
      items.push(validateSearchEntry(entry, type));
    } catch (error) {
      // Don't let one malformed provider item break the whole search.
      console.warn(
        `[trakt] skipped malformed ${type} search result`,
      );
    }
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


/* ---------- External ID lookup ---------- */

async function lookupByExternalId(
  options: TraktIdLookupOptions,
): Promise<TraktPage<TraktSearchResult>> {
  const id = options.id.trim();

  if (options.idType === "imdb" && !/^tt\d{7,10}$/.test(id)) {
    throw badRequest(
      "INVALID_IMDB_ID",
      "A valid IMDb ID is required.",
    );
  }

  if (options.idType === "tmdb" && !/^\d+$/.test(id)) {
    throw badRequest(
      "INVALID_TMDB_ID",
      "A valid TMDb ID is required.",
    );
  }

  const result = await traktGet<unknown>(
    `/search/${options.idType}/${encodeURIComponent(id)}`,
    options.type ? { type: options.type } : undefined,
  );

  if (!result.found) {
    return {
      items: [],
      pagination: {
        page: 1,
        limit: DEFAULT_LIMIT,
        pageCount: null,
        itemCount: null,
      },
    };
  }

  const { data, headers } = result.response;

  if (!Array.isArray(data)) {
    throw badProviderResponse();
  }

  const items: TraktSearchResult[] = [];

  for (const entry of data) {
    if (!isRecord(entry)) {
      console.warn("[trakt] skipped malformed ID lookup result");
      continue;
    }

    try {
      if (isRecord(entry.movie)) {
        items.push(validateSearchEntry(entry, "movie"));
      } else if (isRecord(entry.show)) {
        items.push(validateSearchEntry(entry, "show"));
      } else if (isRecord(entry.person)) {
        items.push(validateSearchEntry(entry, "person"));
      }
    } catch {
      console.warn("[trakt] skipped malformed ID lookup result");
    }
  }

  return {
    items,
    pagination: readPagination(headers, 1, DEFAULT_LIMIT),
  };
}

/* ---------- Public service ---------- */

export const traktSearchService = {
  async lookupId(
    options: TraktIdLookupOptions,
  ): Promise<TraktPage<TraktSearchResult>> {
    return lookupByExternalId(options);
  },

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

    // Search movies and shows concurrently.
    const [movies, shows] = await Promise.all([
      searchOneType("movie", {
        ...options,
        query,
        page,
        limit,
        year,
      }),

      searchOneType("show", {
        ...options,
        query,
        page,
        limit,
        year,
      }),
    ]);

    return {
      items: [
        ...movies.items,
        ...shows.items,
      ],

      pagination: {
        page,
        limit,
        pageCount: null,

        // Combined total is only known when both providers
        // returned their pagination count.
        itemCount:
          movies.pagination.itemCount === null ||
          shows.pagination.itemCount === null
            ? null
            : movies.pagination.itemCount +
              shows.pagination.itemCount,
      },
    };
  },
} as const;