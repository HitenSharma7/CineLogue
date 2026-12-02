
import { AppError } from "../../../utils/AppError";

import {
  getTraktGenres,
  type TraktGenre,
} from "../../../integrations/trakt/trakt.genres";

import { traktDiscoveryService } from "../../../integrations/trakt/trakt.discovery";

import { mapDiscoveryResponse } from "../movies.mapper";

import type { SearchResult } from "../movies.types";
import type {
  GenreParams,
  GenreQuery,
} from "../movies.validation";

type MediaType = "movie" | "series";

export interface GenreTitlesResult {
  genre: TraktGenre;
  movies: SearchResult | null;
  shows: SearchResult | null;
}

function genreNotFound(): AppError {
  return new AppError(
    404,
    "GENRE_NOT_FOUND",
    "The requested genre is not available for this media type.",
  );
}

export async function getGenreTitles(
  params: GenreParams,
  query: GenreQuery,
): Promise<GenreTitlesResult> {
  const requestedTypes: MediaType[] =
    query.type === "all"
      ? ["movie", "series"]
      : [query.type];

  // Fetch the relevant Trakt genre catalogues.
  const catalogues = await Promise.all(
    requestedTypes.map(async (type) => ({
      type,
      genres: await getTraktGenres(
        type === "movie" ? "movies" : "shows",
      ),
    })),
  );

  // Find the requested genre in the supported catalogues.
  const genre = catalogues
    .flatMap((catalogue) => catalogue.genres)
    .find((item) => item.slug === params.slug);

  if (!genre) {
    throw genreNotFound();
  }

  const movieGenreExists =
    catalogues
      .find((catalogue) => catalogue.type === "movie")
      ?.genres.some((item) => item.slug === params.slug) ?? false;

  const showGenreExists =
    catalogues
      .find((catalogue) => catalogue.type === "series")
      ?.genres.some((item) => item.slug === params.slug) ?? false;

  // Fetch matching titles in parallel.
  const [movies, shows] = await Promise.all([
    requestedTypes.includes("movie") && movieGenreExists
      ? (async () => {
          const result =
            await traktDiscoveryService.popularMovies({
              page: query.page,
              limit: query.limit,
              genres: params.slug,
            });

          return mapDiscoveryResponse(
            result.items,
            "movie",
            {
              page: result.pagination.page,
              pages: result.pagination.pageCount,
              total: result.pagination.itemCount,
            },
          );
        })()
      : Promise.resolve(null),

    requestedTypes.includes("series") && showGenreExists
      ? (async () => {
          const result =
            await traktDiscoveryService.popularShows({
              page: query.page,
              limit: query.limit,
              genres: params.slug,
            });

          return mapDiscoveryResponse(
            result.items,
            "show",
            {
              page: result.pagination.page,
              pages: result.pagination.pageCount,
              total: result.pagination.itemCount,
            },
          );
        })()
      : Promise.resolve(null),
  ]);

  return {
    genre,
    movies,
    shows,
  };
}
