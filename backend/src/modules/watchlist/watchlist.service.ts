import { AppError } from "../../utils/AppError";
import { getTitleDetails } from "../movies/movies.service";
import { watchlistRepository } from "./watchlist.repository";

import type { AddWatchlistBody, WatchlistQuery } from "./watchlist.validation";

function pagination(page: number, limit: number, total: number) {
  return { page, limit, total, pages: Math.ceil(total / limit) };
}

export async function addTitleToWatchlist(userId: string, input: AddWatchlistBody) {
  const details = await getTitleDetails(
    { id: input.id },
    { type: input.type },
  );

  const provider = details.ids.imdb ? "IMDB" : details.ids.tmdb !== null ? "TMDB" : null;
  const externalId = details.ids.imdb ?? (details.ids.tmdb !== null ? String(details.ids.tmdb) : null);

  if (!provider || !externalId) {
    throw new AppError(
      502,
      "PROVIDER_ERROR",
      "The movie data service did not return a supported external ID.",
    );
  }

  const releaseDate = details.releaseDate ? new Date(details.releaseDate) : null;

  return watchlistRepository.add({
    userId,
    provider,
    externalId,
    title: details.title,
    mediaType: details.type === "movie" ? "MOVIE" : "SERIES",
    year: details.year,
    runtime: details.runtime,
    overview: details.plot,
    posterUrl: details.poster,
    backdropUrl: details.backdrop,
    releaseDate: releaseDate && !Number.isNaN(releaseDate.getTime()) ? releaseDate : null,
  });
}

export async function getUserWatchlist(userId: string, query: WatchlistQuery) {
  const result = await watchlistRepository.findMany(userId, query.page, query.limit);

  return {
    items: result.items,
    pagination: pagination(query.page, query.limit, result.total),
  };
}

export async function removeTitleFromWatchlist(userId: string, mediaItemId: string) {
  await watchlistRepository.remove(userId, mediaItemId);
}
