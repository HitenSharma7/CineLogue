import { traktSearchService } from "../../../integrations/trakt/trakt.search";
import { traktDetailsService } from "../../../integrations/trakt/trakt.details";

import {
  mapDetailsResponse,
  mapSearchResponse,
} from "../movies.mapper";

import type {
  SearchResult,
  TitleSummary,
} from "../movies.types";

import type {
  CatalogueMediaType,
  CatalogueTitle,
} from "./catalogue.types";

import { toCatalogueGenres } from "../genres/genre.normalizer";

type TraktMediaType = "movie" | "show";

interface CatalogueSearchQuery {
  q: string;
  page: number;
  type: CatalogueMediaType;
}

function toTraktType(type: CatalogueMediaType): TraktMediaType {
  return type === "movie" ? "movie" : "show";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function matchesSummaryIds(
  item: unknown,
  summary: TitleSummary,
): boolean {
  if (!isRecord(item) || !isRecord(item.ids)) {
    return false;
  }

  const ids = item.ids;

  if (summary.ids.imdb) {
    return ids.imdb === summary.ids.imdb;
  }

  if (summary.ids.tmdb !== null) {
    return (
      typeof ids.tmdb === "number" &&
      ids.tmdb === summary.ids.tmdb
    );
  }

  return false;
}

function getTraktId(item: unknown): string | null {
  if (!isRecord(item) || !isRecord(item.ids)) {
    return null;
  }

  const id = item.ids.trakt;

  return typeof id === "number" && Number.isSafeInteger(id) && id > 0
    ? String(id)
    : null;
}

function toMapperSearchResponse(
  result: Awaited<ReturnType<typeof traktSearchService.search>>,
) {
  return {
    results: result.items.map((entry) => ({
      type: entry.type,
      score: entry.score,
      [entry.type]: entry.item,
    })),
    page: result.pagination.page,
    pages: result.pagination.pageCount,
    total: result.pagination.itemCount,
  };
}

/**
 * Fetch detailed title information and extract normalized genres.
 *
 * Catalogue ingestion resolves the external IDs to Trakt's native ID
 * before fetching full title details.
 */
export async function fetchCatalogueTitle(
  summary: TitleSummary,
  fallbackType: CatalogueMediaType,
): Promise<CatalogueTitle | null> {
  const { imdb, tmdb } = summary.ids;

  if (!imdb && tmdb === null) {
    return null;
  }

  const type: CatalogueMediaType =
    summary.type === "series" || summary.type === "show"
      ? "series"
      : summary.type === "movie"
        ? "movie"
        : fallbackType;

  const traktType = toTraktType(type);

  const searchQuery = imdb ?? String(tmdb);

  const searchResult = await traktSearchService.search({
    query: searchQuery,
    type: traktType,
    page: 1,
    limit: 10,
  });

  const resolved = searchResult.items.find((entry) => {
    return (
      entry.type === traktType &&
      matchesSummaryIds(entry.item, summary)
    );
  });

  if (!resolved) {
    return null;
  }

  const traktId = getTraktId(resolved.item);

  if (!traktId) {
    return null;
  }

  const rawDetails =
    traktType === "movie"
      ? await traktDetailsService.movie(traktId)
      : await traktDetailsService.show(traktId);

  const requestedIds = imdb
    ? { imdb }
    : { tmdb: tmdb! };

  const details = mapDetailsResponse(rawDetails, requestedIds);

  const resolvedType: CatalogueMediaType =
    details.type === "series" || details.type === "show"
      ? "series"
      : details.type === "movie"
        ? "movie"
        : type;

  return {
    ids: details.ids,
    title: details.title,
    year: details.year,
    type: resolvedType,
    poster: details.poster ?? summary.poster,
    score: summary.score,
    plot: details.plot,
    genres: toCatalogueGenres(details.genres),
  };
}

/**
 * Search Trakt for catalogue-ingestion candidates.
 *
 * This internal query intentionally uses Trakt pagination rather than
 * public API validation limits.
 */
export async function searchCatalogueCandidates(
  query: CatalogueSearchQuery,
): Promise<SearchResult> {
  const result = await traktSearchService.search({
    query: query.q,
    type: toTraktType(query.type),
    page: query.page,
  });

  return mapSearchResponse(toMapperSearchResponse(result));
}