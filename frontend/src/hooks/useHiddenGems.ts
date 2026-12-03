
import { useCallback, useEffect, useState } from 'react';
import type { TitleSummary } from '@/type/movie';

type TraktIds = {
  imdb?: string | null;
  tmdb?: number | null;
  trakt?: number | null;
};

type TraktPopularItem = {
  title: string;
  year?: number | null;
  ids?: TraktIds;
  rating?: number;
  votes?: number;
  watchers?: number;
  images?: {
    poster?: string[];
  };
};

type HiddenGemsStatus = 'loading' | 'ready' | 'error';

const CLIENT_ID = process.env.EXPO_PUBLIC_TRAKT_CLIENT_ID;

const CACHE_TTL = 15 * 60 * 1000;
const cache = new Map<string, { items: TitleSummary[]; timestamp: number }>();

const MIN_RATING = 7.3;
const MIN_VOTES = 250;
const MAX_WATCHERS = 25_000;
const PAGES_TO_SCAN = 3;
const ITEMS_PER_PAGE = 50;

function cacheKey(type: 'movie' | 'series') {
  return `hidden-gems:${type}`;
}

function toPosterUrl(path?: string): string | null {
  if (!path) return null;
  return path.startsWith('http') ? path : `https://${path}`;
}

function isHiddenGem(item: TraktPopularItem): boolean {
  const rating = item.rating ?? 0;
  const votes = item.votes ?? 0;
  const watchers = item.watchers ?? 0;

  return (
    rating >= MIN_RATING &&
    votes >= MIN_VOTES &&
    watchers <= MAX_WATCHERS
  );
}

function mapItem(
  item: TraktPopularItem,
  type: 'movie' | 'series',
): TitleSummary {
  return {
    ids: {
      imdb: item.ids?.imdb ?? null,
      tmdb: item.ids?.tmdb ?? null,
      mdblist: null,
    },
    title: item.title,
    year: item.year ?? null,
    type,
    poster: toPosterUrl(item.images?.poster?.[0]),
    score: item.rating ?? null,
  };
}

async function fetchPopularPage(
  type: 'movie' | 'series',
  page: number,
  signal: AbortSignal,
): Promise<TraktPopularItem[]> {
  if (!CLIENT_ID) {
    throw new Error(
      'Trakt Client ID is missing. Add EXPO_PUBLIC_TRAKT_CLIENT_ID to your frontend environment.',
    );
  }

  const endpoint = type === 'movie' ? 'movies' : 'shows';

  const url = new URL(`https://api.trakt.tv/${endpoint}/popular`);
  url.searchParams.set('page', String(page));
  url.searchParams.set('limit', String(ITEMS_PER_PAGE));
  url.searchParams.set('extended', 'full');

  const response = await fetch(url.toString(), {
    signal,
    headers: {
      'trakt-api-key': CLIENT_ID,
      'trakt-api-version': '2',
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Trakt request failed (${response.status})`);
  }

  return response.json();
}

async function loadHiddenGems(
  type: 'movie' | 'series',
  signal: AbortSignal,
): Promise<TitleSummary[]> {
  const key = cacheKey(type);
  const cached = cache.get(key);

  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.items;
  }

  const pages = await Promise.all(
    Array.from({ length: PAGES_TO_SCAN }, (_, index) =>
      fetchPopularPage(type, index + 1, signal),
    ),
  );

  const candidates = pages.flat().filter(isHiddenGem);

  // Prefer strong ratings while keeping the result set diverse.
  const sorted = candidates.sort((a, b) => {
    const ratingA = a.rating ?? 0;
    const ratingB = b.rating ?? 0;
    const votesA = a.votes ?? 0;
    const votesB = b.votes ?? 0;

    const scoreA = ratingA + Math.log10(votesA + 1) * 0.15;
    const scoreB = ratingB + Math.log10(votesB + 1) * 0.15;

    return scoreB - scoreA;
  });

  const items = sorted
    .map((item) => mapItem(item, type))
    .filter((item) => item.poster);

  cache.set(key, { items, timestamp: Date.now() });

  return items;
}

export function useHiddenGems(
  type: 'movie' | 'series' = 'movie',
  excludedIds: string[] = [],
) {
  const [items, setItems] = useState<TitleSummary[]>([]);
  const [status, setStatus] = useState<HiddenGemsStatus>('loading');
  const [error, setError] = useState<Error | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    setStatus('loading');
    setError(null);

    loadHiddenGems(type, controller.signal)
      .then((results) => {
        if (controller.signal.aborted) return;

        const excluded = new Set(excludedIds);

        const filtered = results.filter((item) => {
          const imdb = item.ids.imdb;
          const tmdb = item.ids.tmdb;

          return (
            (!imdb || !excluded.has(imdb)) &&
            (!tmdb || !excluded.has(`tmdb:${tmdb}`))
          );
        });

        setItems(filtered);
        setStatus('ready');
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;

        setError(
          err instanceof Error
            ? err
            : new Error('Unable to load Hidden Gems.'),
        );
        setStatus('error');
      });

    return () => controller.abort();
  }, [type, excludedIds, retryCount]);

  const retry = useCallback(() => {
    setRetryCount((count) => count + 1);
  }, []);

  return {
    items,
    status,
    error,
    retry,
  };
}
