import { AppError } from "../../utils/AppError";

import { traktSearchService } from "../../integrations/trakt/trakt.search";
import { traktDetailsService } from "../../integrations/trakt/trakt.details";
import { traktDiscoveryService } from "../../integrations/trakt/trakt.discovery";

import {
  mapDetailsResponse,
  mapSearchResponse,
  mapDiscoveryResponse,
  mapTitleDetailsWithCredits,
} from "./movies.mapper";

import type { SearchResult, TitleDetails } from "./movies.types";

import type {
  SearchQuery,
  TitleDetailsQuery,
  TitleIdParams,
  DiscoveryQuery,
} from "./movies.validation";

type MediaType = "movie" | "show";

function isImdbId(id: string): boolean {
  return /^tt\d{7,10}$/.test(id);
}

function isTmdbId(id: string): boolean {
  return /^\d+$/.test(id);
}

function normalizeMediaType(type?: string): MediaType | undefined {
  if (type === "movie") return "movie";
  if (type === "series" || type === "show") return "show";
  return undefined;
}

function providerFailure(): AppError {
  return new AppError(
    502,
    "PROVIDER_ERROR",
    "The movie data service is temporarily unavailable.",
  );
}

function titleNotFound(): AppError {
  return new AppError(
    404,
    "TITLE_NOT_FOUND",
    "No title was found for that ID.",
  );
}

function invalidIdError(): AppError {
  return new AppError(
    400,
    "VALIDATION_ERROR",
    "Request validation failed.",
    [
      {
        location: "params",
        path: "id",
        message: "A valid IMDb or TMDb ID is required.",
      },
    ],
  );
}

function invalidTypeError(): AppError {
  return new AppError(
    400,
    "VALIDATION_ERROR",
    "Request validation failed.",
    [
      {
        location: "query",
        path: "type",
        message: "type (movie or series) is required when using a TMDb ID.",
      },
    ],
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Trakt provider responses are wrapped in:
 * {
 *   found: true,
 *   response: {
 *     data: {...},
 *     headers: {...}
 *   }
 * }
 *
 * The mapper needs the actual data object, not the wrapper.
 */
function unwrapTraktData(result: unknown): unknown {
  if (
    isRecord(result) &&
    result.found === true &&
    isRecord(result.response)
  ) {
    return result.response.data;
  }

  // Allow direct provider data as well, if a service returns an unwrapped result.
  return result;
}

function getTraktId(item: unknown): string | null {
  if (!isRecord(item) || !isRecord(item.ids)) {
    return null;
  }

  const traktId = item.ids.trakt;

  if (
    typeof traktId !== "number" ||
    !Number.isSafeInteger(traktId) ||
    traktId <= 0
  ) {
    return null;
  }

  return String(traktId);
}

function matchesRequestedId(item: unknown, requestedId: string): boolean {
  if (!isRecord(item) || !isRecord(item.ids)) {
    return false;
  }

  const ids = item.ids;

  if (isImdbId(requestedId)) {
    return typeof ids.imdb === "string" && ids.imdb === requestedId;
  }

  if (isTmdbId(requestedId)) {
    return (
      typeof ids.tmdb === "number" &&
      Number.isSafeInteger(ids.tmdb) &&
      ids.tmdb === Number(requestedId)
    );
  }

  return false;
}

function toMapperSearchResponse(
  result: Awaited<ReturnType<typeof traktSearchService.search>>,
) {
  return {
    results: result.items
      .filter((entry) => entry.type === "movie" || entry.type === "show")
      .map((entry) => ({
        type: entry.type,
        score: entry.score,
        [entry.type]: entry.item,
      })),
    page: result.pagination.page,
    pages: result.pagination.pageCount,
    total: result.pagination.itemCount,
  };
}

export async function searchTitles(
  query: SearchQuery,
): Promise<SearchResult> {
  try {
    const result = await traktSearchService.search({
      query: query.q,
      type: normalizeMediaType(query.type),
      page: query.page,
    });

    return mapSearchResponse(toMapperSearchResponse(result));
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    console.error("[trakt] search request failed");

    throw providerFailure();
  }
}

export async function getTitleDetails(
  params: TitleIdParams,
  query: TitleDetailsQuery,
): Promise<TitleDetails> {
  const id = params.id.trim();

  const imdb = isImdbId(id);
  const tmdb = isTmdbId(id);

  if (!imdb && !tmdb) {
    throw invalidIdError();
  }

  if (tmdb && !query.type) {
    throw invalidTypeError();
  }

  const requestedType = normalizeMediaType(query.type);

  try {
    /*
     * Resolve IMDb/TMDb IDs through Trakt's dedicated ID lookup endpoint,
     * rather than sending an ID through ordinary text search.
     */
    const lookupResult = await traktSearchService.lookupId({
      id,
      idType: imdb ? "imdb" : "tmdb",
      type: requestedType,
    });

    const resolvedEntry = lookupResult.items.find((entry) => {
      if (entry.type !== "movie" && entry.type !== "show") {
        return false;
      }

      if (requestedType && entry.type !== requestedType) {
        return false;
      }

      return matchesRequestedId(entry.item, id);
    });

    if (!resolvedEntry) {
      throw titleNotFound();
    }

    const resolvedType: MediaType =
      resolvedEntry.type === "movie" ? "movie" : "show";

    const traktId = getTraktId(resolvedEntry.item);

    if (!traktId) {
      throw titleNotFound();
    }

    const detailsResult =
      resolvedType === "movie"
        ? await traktDetailsService.movie(traktId)
        : await traktDetailsService.show(traktId);

    // IMPORTANT: unwrap the Trakt provider response before passing it to the mapper.
    const detailsRaw = unwrapTraktData(detailsResult);

    console.log("[TRAKT DETAILS DEBUG]", {
      isRecord: isRecord(detailsRaw),
      keys: isRecord(detailsRaw) ? Object.keys(detailsRaw) : [],
      images: isRecord(detailsRaw) ? detailsRaw.images : undefined,
    });

    const requestedIds = {
      ...(imdb ? { imdb: id } : {}),
      ...(tmdb ? { tmdb: Number(id) } : {}),
    };

    const details = mapDetailsResponse(
      detailsRaw,
      requestedIds,
      resolvedType,
    );

    try {
      const creditsResult =
        resolvedType === "movie"
          ? await traktDetailsService.movieCredits(traktId)
          : await traktDetailsService.showCredits(traktId);

      // Credits may also be wrapped by the provider integration.
      const creditsRaw = unwrapTraktData(creditsResult);

      return mapTitleDetailsWithCredits(
        detailsRaw,
        creditsRaw,
        requestedIds,
        resolvedType,
      );
    } catch {
      console.error(
        "[trakt] credits unavailable; returning title details without credits",
      );

      return details;
    }
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    console.error("[trakt] title details request failed");

    throw providerFailure();
  }
}

export type DiscoveryCategory = "trending" | "popular" | "anticipated";

export async function getDiscovery(
  category: DiscoveryCategory,
  query: DiscoveryQuery,
): Promise<SearchResult> {
  const mediaType: MediaType = query.type === "movie" ? "movie" : "show";

  try {
    let result;

    if (category === "trending") {
      result =
        mediaType === "movie"
          ? await traktDiscoveryService.trendingMovies({
              page: query.page,
              limit: query.limit,
            })
          : await traktDiscoveryService.trendingShows({
              page: query.page,
              limit: query.limit,
            });
    } else if (category === "popular") {
      result =
        mediaType === "movie"
          ? await traktDiscoveryService.popularMovies({
              page: query.page,
              limit: query.limit,
            })
          : await traktDiscoveryService.popularShows({
              page: query.page,
              limit: query.limit,
            });
    } else {
      result =
        mediaType === "movie"
          ? await traktDiscoveryService.anticipatedMovies({
              page: query.page,
              limit: query.limit,
            })
          : await traktDiscoveryService.anticipatedShows({
              page: query.page,
              limit: query.limit,
            });
    }

    const mediaItems = result.items
      .map((entry: unknown) => {
        if (!isRecord(entry)) return null;

        if (mediaType === "movie" && isRecord(entry.movie)) {
          return entry.movie;
        }

        if (mediaType === "show" && isRecord(entry.show)) {
          return entry.show;
        }

        if (typeof entry.title === "string" && isRecord(entry.ids)) {
          return entry;
        }

        return null;
      })
      .filter(
        (item): item is Record<string, unknown> => item !== null,
      );

    return mapDiscoveryResponse(mediaItems, mediaType, {
      page: result.pagination.page,
      pages: result.pagination.pageCount,
      total: result.pagination.itemCount,
    });
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    console.error("[trakt] discovery request failed");

    throw providerFailure();
  }
}

/**
 * Hindi Hits discovery.
 *
 * Fetches popular movies from Trakt filtered by Hindi language.
 * Endpoint: /movies/popular?languages=hi
 */
export async function getHindiHits(
  query: DiscoveryQuery,
): Promise<SearchResult> {
  try {
    const result = await traktDiscoveryService.popularMovies({
      page: query.page,
      limit: query.limit,
      languages: "hi",
    });

    // Trakt items are already typed as TraktMedia.
    // No unnecessary filter or type predicate is needed.
    const mediaItems = result.items;

    return mapDiscoveryResponse(mediaItems, "movie", {
      page: result.pagination.page,
      pages: result.pagination.pageCount,
      total: result.pagination.itemCount,
    });
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    console.error("[trakt] Hindi Hits discovery request failed");

    throw providerFailure();
  }
}