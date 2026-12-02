import { AppError } from "../../utils/AppError";
import { traktGet } from "./trakt.client";

export type TraktGenreType = "movies" | "shows";

export interface TraktGenre {
  name: string;
  slug: string;
}

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

const cache = new Map<
  TraktGenreType,
  { data: TraktGenre[]; expiresAt: number }
>();
const inFlight = new Map<TraktGenreType, Promise<TraktGenre[]>>();

function badResponse(): AppError {
  return new AppError(
    502,
    "PROVIDER_BAD_RESPONSE",
    "The movie data service returned an unexpected response.",
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function fetchGenres(type: TraktGenreType): Promise<TraktGenre[]> {
  const result = await traktGet<unknown>(`/genres/${type}`);

  if (!result.found || !Array.isArray(result.response.data)) {
    throw badResponse();
  }

  const genres: TraktGenre[] = [];
  const seen = new Set<string>();

  for (const item of result.response.data) {
    if (
      !isRecord(item) ||
      typeof item.name !== "string" ||
      typeof item.slug !== "string"
    ) {
      throw badResponse();
    }

    const name = item.name.trim();
    const slug = item.slug.trim().toLowerCase();

    if (!name || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      throw badResponse();
    }

    // Trakt may expose a "None" placeholder; it is not a selectable genre.
    if (slug === "none" || seen.has(slug)) continue;

    seen.add(slug);
    genres.push({ name, slug });
  }

  return genres;
}

export async function getTraktGenres(
  type: TraktGenreType,
): Promise<TraktGenre[]> {
  const cached = cache.get(type);

  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const pending = inFlight.get(type);
  if (pending) return pending;

  const request = fetchGenres(type)
    .then((genres) => {
      cache.set(type, {
        data: genres,
        expiresAt: Date.now() + CACHE_TTL_MS,
      });
      return genres;
    })
    .finally(() => {
      inFlight.delete(type);
    });

  inFlight.set(type, request);
  return request;
}
