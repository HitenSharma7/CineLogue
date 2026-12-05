import { apiDelete, apiGet, apiPost } from "./apiClient";
import type { TitleDetails } from "@/type/movie";

export type WatchlistMedia = {
  id: string;
  title: string;
  mediaType: "MOVIE" | "SERIES";
  year: number | null;
  posterUrl: string | null;
  backdropUrl: string | null;
  externalIds: Array<{ provider: string; externalId: string }>;
};

export type WatchlistItem = {
  id: string;
  addedAt: string;
  mediaItem: WatchlistMedia;
};

type Envelope<T> = { success: boolean; data: T };
type Pagination = { page: number; limit: number; total: number; pages: number };

export async function getWatchlist(token: string, page = 1, limit = 20, signal?: AbortSignal) {
  const response = await apiGet("/api/v1/watchlist", {
    token,
    signal,
    query: { page, limit },
  }) as Envelope<{ items: WatchlistItem[]; pagination: Pagination }>;

  return response.data;
}

export async function addToWatchlist(token: string, title: Pick<TitleDetails, "ids" | "type">) {
  const id = title.ids.imdb ?? (title.ids.tmdb !== null ? String(title.ids.tmdb) : null);
  const type = title.type === "show" ? "series" : title.type;

  if (!id || (type !== "movie" && type !== "series")) {
    throw new Error("This title is missing a supported provider ID or media type.");
  }

  const response = await apiPost("/api/v1/watchlist", { id, type }, token) as Envelope<WatchlistItem>;
  return response.data;
}

export async function removeFromWatchlist(token: string, mediaItemId: string) {
  await apiDelete(`/api/v1/watchlist/${encodeURIComponent(mediaItemId)}`, token);
}
