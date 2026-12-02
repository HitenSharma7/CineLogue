
import { traktGet } from "./trakt.client";
import { AppError } from "../../utils/AppError";

/* ---------- Types ---------- */

export type TraktGenreType = "movies" | "shows";

export interface TraktGenre {
  name: string;
  slug: string;
}

/* ---------- Constants ---------- */

const GENRE_CACHE_TTL = 24 * 60 * 60 * 1000;

/* ---------- Cache ---------- */

interface GenreCacheEntry {
  data: TraktGenre[];
  expiresAt: number;
}

const genreCache = new Map<
  TraktGenreType,
  GenreCacheEntry
>();

const genreRequests = new Map<
  TraktGenreType,
  Promise<TraktGenre[]>
>();

/* ---------- Validation ---------- */

function isRecord(
  value: unknown,
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function isValidGenre(
  value: unknown,
): value is TraktGenre {
  if (!isRecord(value)) return false;

  return (
    typeof value.name === "string" &&
    value.name.trim().length > 0 &&
    typeof value.slug === "string" &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value.slug)
  );
}

function normalizeGenres(
  data: unknown,
): TraktGenre[] {
  if (!Array.isArray(data)) {
    throw new AppError(
      502,
      "PROVIDER_BAD_RESPONSE",
      "The movie data service returned an unexpected genre response.",
    );
  }

  const genres: TraktGenre[] = [];
  const seenSlugs = new Set<string>();

  for (const item of data) {
    if (!isValidGenre(item)) {
      throw new AppError(
        502,
        "PROVIDER_BAD_RESPONSE",
        "The movie data service returned invalid genre data.",
      );
    }

    const name = item.name.trim();
    const slug = item.slug.trim().toLowerCase();

    if (slug === "none" || seenSlugs.has(slug)) {
      continue;
    }

    seenSlugs.add(slug);

    genres.push({
      name,
      slug,
    });
  }

  return genres;
}

/* ---------- Genre Fetcher ---------- */

async function fetchGenres(
  type: TraktGenreType,
): Promise<TraktGenre[]> {
  const endpoint = `/genres/${type}`;

  const result = await traktGet<unknown>(endpoint);

  if (!result.found) {
    throw new AppError(
      502,
      "PROVIDER_UNAVAILABLE",
      "Unable to retrieve genres from the movie data service.",
    );
  }

  const genres = normalizeGenres(
    result.response.data,
  );

  genreCache.set(type, {
    data: genres,
    expiresAt: Date.now() + GENRE_CACHE_TTL,
  });

  return genres;
}

/* ---------- Public Service ---------- */

export async function getTraktGenres(
  type: TraktGenreType,
): Promise<TraktGenre[]> {
  // Return cached genres if still valid.
  const cached = genreCache.get(type);

  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  // Reuse an already-running request.
  const existingRequest = genreRequests.get(type);

  if (existingRequest) {
    return existingRequest;
  }

  const request = fetchGenres(type);

  genreRequests.set(type, request);

  try {
    return await request;
  } finally {
    genreRequests.delete(type);
  }
}
