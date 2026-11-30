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

export interface TraktSearchResult {
  type: TraktSearchType;
  score: number | null;
  item: unknown;
}

interface RawSearchEntry {
  score?: unknown;
  movie?: unknown;
  show?: unknown;
  person?: unknown;
}

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

function normalizePage(value?: number): number {
  return Number.isInteger(value) && value! >= 1 ? value! : 1;
}

function normalizeLimit(value?: number): number {
  if (!Number.isInteger(value) || value! < 1) return DEFAULT_LIMIT;
  return Math.min(value!, MAX_LIMIT);
}

function readHeaderInt(headers: Headers, name: string): number | null {
  const value = headers.get(name);
  if (!value || !/^\d+$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

async function searchOneType(
  type: TraktSearchType,
  options: TraktSearchOptions,
): Promise<TraktPage<TraktSearchResult>> {
  const page = normalizePage(options.page);
  const limit = normalizeLimit(options.limit);

  const result = await traktGet<RawSearchEntry[]>("/search/" + type, {
    query: options.query.trim(),
    page,
    limit,
    year: options.year,
  });

  if (!result.found) {
    return {
      items: [],
      pagination: { page, limit, pageCount: null, itemCount: null },
    };
  }

  const { data, headers } = result.response;
  if (!Array.isArray(data)) {
    throw new Error(`Trakt returned a non-array response for search/${type}`);
  }

  return {
    items: data.map((entry) => ({
      type,
      score:
        typeof entry.score === "number" && Number.isFinite(entry.score)
          ? entry.score
          : null,
      item: entry[type],
    })),
    pagination: {
      page: readHeaderInt(headers, "X-Pagination-Page") ?? page,
      limit: readHeaderInt(headers, "X-Pagination-Limit") ?? limit,
      pageCount: readHeaderInt(headers, "X-Pagination-Page-Count"),
      itemCount: readHeaderInt(headers, "X-Pagination-Item-Count"),
    },
  };
}

export const traktSearchService = {
  async search(options: TraktSearchOptions): Promise<TraktPage<TraktSearchResult>> {
    const query = options.query.trim();
    if (query.length < 2) {
      return {
        items: [],
        pagination: {
          page: normalizePage(options.page),
          limit: normalizeLimit(options.limit),
          pageCount: null,
          itemCount: null,
        },
      };
    }

    if (options.type) {
      return searchOneType(options.type, { ...options, query });
    }

    const [movies, shows] = await Promise.all([
      searchOneType("movie", { ...options, query }),
      searchOneType("show", { ...options, query }),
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
