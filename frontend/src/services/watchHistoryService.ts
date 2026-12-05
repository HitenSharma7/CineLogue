import { apiDelete, apiGet, apiPost } from "./apiClient";

export type WatchHistoryMedia = {
  id: string;
  title: string;
  mediaType: "MOVIE" | "SERIES";
  year: number | null;
  posterUrl: string | null;
  backdropUrl: string | null;
  externalIds: Array<{ provider: string; externalId: string }>;
};

export type WatchHistoryItem = {
  id: string;
  watchCount: number;
  firstWatchedAt: string;
  lastWatchedAt: string;
  rating: number | null;
  hasReview: boolean;
  mediaItem: WatchHistoryMedia;
};

type Envelope<T> = { success: boolean; data: T };
type Pagination = { page: number; limit: number; total: number; pages: number };

export async function getWatchHistory(
  token: string,
  page = 1,
  limit = 20,
  type?: "movie" | "series",
  signal?: AbortSignal,
) {
  const response = await apiGet("/api/v1/watch-history", {
    token,
    signal,
    query: { page, limit, ...(type ? { type } : {}) },
  }) as Envelope<{ items: WatchHistoryItem[]; pagination: Pagination }>;
  return response.data;
}

export async function markTitleWatched(
  token: string,
  title: { ids: { imdb?: string | null; tmdb?: number | null }; type: "movie" | "show" | "series" },
) {
  const id = title.ids.imdb ?? (title.ids.tmdb != null ? String(title.ids.tmdb) : null);
  const type = title.type === "show" ? "series" : title.type;
  if (!id || (type !== "movie" && type !== "series")) {
    throw new Error("This title is missing a supported provider ID or media type.");
  }
  const response = await apiPost("/api/v1/watch-history", { id, type }, token) as Envelope<WatchHistoryItem>;
  return response.data;
}

export async function removeFromWatchHistory(token: string, mediaItemId: string) {
  await apiDelete("/api/v1/watch-history/" + encodeURIComponent(mediaItemId), token);
}
