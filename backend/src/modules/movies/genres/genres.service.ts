import { AppError } from "../../../utils/AppError";
import { getTraktGenres, type TraktGenre } from "../../../integrations/trakt/trakt.genres";
import { traktDiscoveryService } from "../../../integrations/trakt/trakt.discovery";
import { mapDiscoveryResponse } from "../movies.mapper";
import type { SearchResult } from "../movies.types";
import type { GenreParams, GenreQuery } from "../movies.validation";

export interface GenreTitlesResult {
  genre: TraktGenre;
  movies: SearchResult | null;
  shows: SearchResult | null;
}

type MediaType = "movie" | "series";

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
    query.type === "all" ? ["movie", "series"] : [query.type];

  const catalogues = await Promise.all(
    requestedTypes.map(async (type) => ({
      type,
      genres: await getTraktGenres(type === "movie" ? "movies" : "shows"),
    })),
  );

  const available = catalogues.flatMap(({ genres }) => genres);
  const genre = available.find((item) => item.slug === params.slug);

  if (!genre) throw genreNotFound();

  const [movies, shows] = await Promise.all([
    requestedTypes.includes("movie")
      ? (async () => {
          const movieGenre = catalogues
            .find((item) => item.type === "movie")
            ?.genres.find((item) => item.slug === params.slug);
          if (!movieGenre) return null;

          const result = await traktDiscoveryService.popularMovies({
            page: query.page,
            limit: query.limit,
            genres: params.slug,
          });

          return mapDiscoveryResponse(result.items, "movie", {
            page: result.pagination.page,
            pages: result.pagination.pageCount,
            total: result.pagination.itemCount,
          });
        })()
      : Promise.resolve(null),
    requestedTypes.includes("series")
      ? (async () => {
          const showGenre = catalogues
            .find((item) => item.type === "series")
            ?.genres.find((item) => item.slug === params.slug);
          if (!showGenre) return null;

          const result = await traktDiscoveryService.popularShows({
            page: query.page,
            limit: query.limit,
            genres: params.slug,
          });

          return mapDiscoveryResponse(result.items, "show", {
            page: result.pagination.page,
            pages: result.pagination.pageCount,
            total: result.pagination.itemCount,
          });
        })()
      : Promise.resolve(null),
  ]);

  return { genre, movies, shows };
}
