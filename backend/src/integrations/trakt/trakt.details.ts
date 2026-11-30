import { traktGet } from "./trakt.client";

export type TraktTitleType = "movie" | "show";

export interface TraktTitleDetailsOptions {
  extended?: "full" | "full,images";
}

export interface TraktCreditsResponse {
  cast?: unknown[];
  crew?: Record<string, unknown[]>;
}

function validateTitleId(id: string): string {
  const normalized = id.trim();
  if (!normalized || normalized.length > 100) {
    throw new Error("Invalid Trakt title identifier.");
  }
  return normalized;
}

export const traktDetailsService = {
  async movie(id: string, options: TraktTitleDetailsOptions = {}) {
    const safeId = validateTitleId(id);
    return traktGet<unknown>(`/movies/${encodeURIComponent(safeId)}`, {
      extended: options.extended ?? "full",
    });
  },

  async show(id: string, options: TraktTitleDetailsOptions = {}) {
    const safeId = validateTitleId(id);
    return traktGet<unknown>(`/shows/${encodeURIComponent(safeId)}`, {
      extended: options.extended ?? "full",
    });
  },

  async movieCredits(id: string) {
    const safeId = validateTitleId(id);
    return traktGet<TraktCreditsResponse>(
      `/movies/${encodeURIComponent(safeId)}/people`,
      { extended: "full" },
    );
  },

  async showCredits(id: string) {
    const safeId = validateTitleId(id);
    return traktGet<TraktCreditsResponse>(
      `/shows/${encodeURIComponent(safeId)}/people`,
      { extended: "full" },
    );
  },
} as const;
