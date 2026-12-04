import { useCallback, useEffect, useState } from 'react';
import { isAbort } from '@/services/apiClient';
import { getHiddenGems } from '@/services/movieService';
import type { TitleSummary } from '@/type/movie';

type HiddenGemsStatus = 'loading' | 'ready' | 'error';

const CACHE_TTL = 15 * 60 * 1000;
const cache = new Map<string, { items: TitleSummary[]; timestamp: number }>();

export function useHiddenGems(
  type: 'movie' | 'series' = 'movie',
  excludedIds: string[] = [],
) {
  const [items, setItems] = useState<TitleSummary[]>([]);
  const [status, setStatus] = useState<HiddenGemsStatus>('loading');
  const [error, setError] = useState<Error | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  // A stable primitive avoids reloading when callers pass a new [] each render.
  const excludedKey = [...excludedIds].sort().join('|');

  useEffect(() => {
    const controller = new AbortController();
    const key = `hidden-gems:${type}`;
    const cached = cache.get(key);
    const excluded = new Set(excludedKey ? excludedKey.split('|') : []);

    const applyExclusions = (source: TitleSummary[]) => source.filter((item) =>
      (!item.ids.imdb || !excluded.has(item.ids.imdb)) &&
      (item.ids.tmdb === null || !excluded.has(`tmdb:${item.ids.tmdb}`))
    );

    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      setItems(applyExclusions(cached.items));
      setStatus('ready');
      setError(null);
      return () => controller.abort();
    }

    setStatus('loading');
    setError(null);

    getHiddenGems(type, controller.signal)
      .then((response) => {
        if (controller.signal.aborted) return;
        cache.set(key, { items: response.results, timestamp: Date.now() });
        setItems(applyExclusions(response.results));
        setStatus('ready');
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted || isAbort(err)) return;
        setError(err instanceof Error ? err : new Error('Unable to load Hidden Gems.'));
        setStatus('error');
      });

    return () => controller.abort();
  }, [type, excludedKey, retryCount]);

  const retry = useCallback(() => {
    cache.delete(`hidden-gems:${type}`);
    setRetryCount((count) => count + 1);
  }, [type]);

  return { items, status, error, retry };
}
