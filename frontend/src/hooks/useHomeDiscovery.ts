
import { useCallback, useEffect, useMemo, useState } from 'react';
import { isAbort } from '@/services/apiClient';
import { getDiscovery, getTitleDetails } from '@/services/movieService';
import type { DiscoveryCategory } from '@/services/movieService';
import type { TitleDetails, TitleSummary, TitleType } from '@/type/movie';

export type DiscoveryStatus = 'loading' | 'ready' | 'error';

type DiscoveryResult = {
  status: DiscoveryStatus;
  items: TitleSummary[];
  error: Error | null;
  retry: () => void;
};

const discoveryCache = new Map<string, TitleSummary[]>();
const detailsCache = new Map<string, TitleDetails>();

const DISCOVERY_LIMIT = 20;
const HERO_CONCURRENCY = 3;

function discoveryKey(
  category: DiscoveryCategory,
  type: TitleType,
  countries?: string,
  languages?: string,
) {
  return `${category}:${type}:${countries ?? "all"}:${languages ?? "all"}`;
}

function titleKey(title: TitleSummary) {
  if (title.ids.imdb) return `imdb:${title.ids.imdb}`;
  if (title.ids.tmdb !== null) return `tmdb:${title.ids.tmdb}:${title.type ?? ''}`;
  return `${title.title}:${title.year ?? ''}:${title.type ?? ''}`;
}

function getDetailsRequest(title: TitleSummary): {
  id: string;
  type?: TitleType;
} | null {
  if (title.ids.imdb) {
    return {
      id: title.ids.imdb,
      type:
        title.type === 'movie' || title.type === 'series'
          ? title.type
          : undefined,
    };
  }

  if (title.ids.tmdb !== null) {
    if (title.type !== 'movie' && title.type !== 'series') {
      return null;
    }

    return {
      id: String(title.ids.tmdb),
      type: title.type,
    };
  }

  return null;
}

/**
 * Fetches one live discovery shelf.
 * Successful responses are cached across Home screen visits.
 */
export function useHomeDiscovery(
  category: DiscoveryCategory,
  type: TitleType,
  limit = DISCOVERY_LIMIT,
  countries?: string,
  languages?: string,
): DiscoveryResult {
  const key = discoveryKey(category, type, countries, languages);

  const [items, setItems] = useState<TitleSummary[]>(
    () => discoveryCache.get(key) ?? [],
  );
  const [status, setStatus] = useState<DiscoveryStatus>(
    () => discoveryCache.has(key) ? 'ready' : 'loading',
  );
  const [error, setError] = useState<Error | null>(null);
  const [retryToken, setRetryToken] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const cached = discoveryCache.get(key);

    if (cached) {
      setItems(cached);
      setStatus('ready');
      setError(null);
      return () => controller.abort();
    }

    setStatus('loading');
    setError(null);

    getDiscovery(
      category,
      {
        type,
        page: 1,
        limit,
        countries,
        languages,
      },
      controller.signal,
    )
      .then((response) => {
        if (controller.signal.aborted) return;

        discoveryCache.set(key, response.results);
        setItems(response.results);
        setStatus('ready');
        setError(null);
      })
      .catch((e: unknown) => {
        if (controller.signal.aborted || isAbort(e)) return;

        setItems([]);
        setStatus('error');
        setError(e instanceof Error ? e : new Error('Failed to load titles.'));
      });

    return () => controller.abort();
  }, [category, type, limit, countries, languages, key, retryToken]);

  const retry = useCallback(() => {
    discoveryCache.delete(key);
    setRetryToken((value) => value + 1);
  }, [key]);

  return {
    status,
    items,
    error,
    retry,
  };
}

/**
 * Converts a small number of discovery summaries into full HeroCarousel
 * TitleDetails objects. Successful detail requests are cached.
 */
export function useHomeHero(
  sourceItems: TitleSummary[],
  count = 5,
) {
  const candidates = useMemo(() => {
    const unique = new Map<string, TitleSummary>();

    for (const item of sourceItems) {
      if (!item.poster) continue;

      const request = getDetailsRequest(item);
      if (!request) continue;

      const key = titleKey(item);
      if (!unique.has(key)) unique.set(key, item);
    }

    return Array.from(unique.values()).slice(0, count);
  }, [sourceItems, count]);

  const candidateKey = useMemo(
    () => candidates.map(titleKey).join('|'),
    [candidates],
  );

  const cachedItems = useMemo(
    () => candidates
      .map((item) => detailsCache.get(titleKey(item)))
      .filter((item): item is TitleDetails => item !== undefined),
    [candidateKey],
  );

  const [items, setItems] = useState<TitleDetails[]>(cachedItems);
  const [status, setStatus] = useState<DiscoveryStatus>(
    () => candidates.length === 0
      ? 'ready'
      : cachedItems.length > 0
        ? 'ready'
        : 'loading',
  );
  const [error, setError] = useState<Error | null>(null);
  const [retryToken, setRetryToken] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    const slots: (TitleDetails | undefined)[] = candidates.map(
      (item) => detailsCache.get(titleKey(item)),
    );

    const publish = () => {
      setItems(slots.filter(
        (item): item is TitleDetails => item !== undefined,
      ));
    };

    publish();
    setError(null);

    const pending = candidates
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => !detailsCache.has(titleKey(item)));

    if (pending.length === 0) {
      setStatus('ready');
      return () => controller.abort();
    }

    if (candidates.length === 0) {
      setItems([]);
      setStatus('ready');
      return () => controller.abort();
    }

    setStatus('loading');

    let nextIndex = 0;
    let lastError: Error | null = null;

    const worker = async () => {
      while (!controller.signal.aborted) {
        const job = pending[nextIndex++];
        if (!job) return;

        const request = getDetailsRequest(job.item);
        if (!request) continue;

        try {
          const details = await getTitleDetails(
            request,
            controller.signal,
          );

          if (controller.signal.aborted) return;

          detailsCache.set(titleKey(job.item), details);
          slots[job.index] = details;
          publish();
        } catch (e: unknown) {
          if (controller.signal.aborted || isAbort(e)) return;

          lastError = e instanceof Error
            ? e
            : new Error('Failed to load featured titles.');
        }
      }
    };

    Promise.all(
      Array.from(
        { length: Math.min(HERO_CONCURRENCY, pending.length) },
        () => worker(),
      ),
    ).then(() => {
      if (controller.signal.aborted) return;

      publish();
      setError(slots.some(Boolean) ? null : lastError);
      setStatus('ready');
    });

    return () => controller.abort();
  }, [candidates, candidateKey, retryToken]);

  const retry = useCallback(() => {
    candidates.forEach((item) => detailsCache.delete(titleKey(item)));
    setRetryToken((value) => value + 1);
  }, [candidateKey]);

  return {
    status,
    items,
    error,
    retry,
  };
}
