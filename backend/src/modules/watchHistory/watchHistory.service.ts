import { AppError } from "../../utils/AppError";
import { getTitleDetails } from "../movies/movies.service";
import { watchHistoryRepository } from "./watchHistory.repository";
import type { MarkWatchedBody, WatchHistoryQuery } from "./watchHistory.validation";

function pagination(page: number, limit: number, total: number) {
  return { page, limit, total, pages: Math.ceil(total / limit) };
}

export async function markTitleWatched(userId: string, input: MarkWatchedBody) {
  const details = await getTitleDetails({ id: input.id }, { type: input.type });
  const provider = details.ids.imdb ? "IMDB" : details.ids.tmdb !== null ? "TMDB" : null;
  const externalId = details.ids.imdb ?? (details.ids.tmdb !== null ? String(details.ids.tmdb) : null);

  if (!provider || !externalId) {
    throw new AppError(502, "PROVIDER_ERROR", "The movie data service did not return a supported external ID.");
  }

  const releaseDate = details.releaseDate ? new Date(details.releaseDate) : null;
  const mediaItemId = await watchHistoryRepository.ensureMediaItem({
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

  return watchHistoryRepository.markWatched(userId, mediaItemId);
}

export async function getUserWatchHistory(userId: string, query: WatchHistoryQuery) {
  const result = await watchHistoryRepository.findMany(userId, query.page, query.limit, query.type);
  return { items: result.items.map(item => ({
    ...item,
    rating: item.mediaItem.ratings[0] ? Number(item.mediaItem.ratings[0].value) : null,
    hasReview: item.mediaItem.reviews.length > 0,
    mediaItem: {
      id: item.mediaItem.id,
      title: item.mediaItem.title,
      mediaType: item.mediaItem.mediaType,
      year: item.mediaItem.year,
      posterUrl: item.mediaItem.posterUrl,
      backdropUrl: item.mediaItem.backdropUrl,
      externalIds: item.mediaItem.externalIds,
    },
  })), pagination: pagination(query.page, query.limit, result.total) };
}

export async function removeTitleFromWatchHistory(userId: string, mediaItemId: string) {
  await watchHistoryRepository.remove(userId, mediaItemId);
}
