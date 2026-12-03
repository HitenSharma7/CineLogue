import { useCallback, useEffect, useState } from 'react';
import { apiGet, isAbort, ApiError } from '@/services/apiClient';
import type { ShelfItem, ShelfStatus } from '@/components/PosterShelf';

const HINDI_HITS_PATH = '/api/v1/movies/discovery/hindi';
const CACHE_KEY = 'hindi-hits';

type HindiHitsState = {
  items: ShelfItem[];
  status: ShelfStatus;
  error: Error | null;
};

const cache = new Map<string, ShelfItem[]>();

function readResponse(body: unknown): ShelfItem[] {
  if (
    typeof body !== 'object' ||
    body === null ||
    !('success' in body) ||
    body.success !== true ||
    !('data' in body)
  ) {
    throw new ApiError(
      'invalid-response',
      'Unexpected response from the server.',
    );
  }

  const data = body.data;

  if (
    typeof data !== 'object' ||
    data === null ||
    !('results' in data) ||
    !Array.isArray(data.results)
  ) {
    throw new ApiError(
      'invalid-response',
      'Hindi Hits response was missing results.',
    );
  }

  return data.results.filter((item): item is ShelfItem => {
    if (typeof item !== 'object' || item === null) return false;

    return (
      'title' in item &&
      typeof item.title === 'string' &&
      'ids' in item &&
      typeof item.ids === 'object' &&
      item.ids !== null &&
      'poster' in item
    );
  });
}

export function useHindiHits() {
  const cachedItems = cache.get(CACHE_KEY);

  const [state, setState] = useState<HindiHitsState>({
    items: cachedItems ?? [],
    status: cachedItems ? 'ready' : 'loading',
    error: null,
  });

  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    const loadHindiHits = async () => {
      const existing = cache.get(CACHE_KEY);

      if (existing && retryKey === 0) {
        setState({
          items: existing,
          status: 'ready',
          error: null,
        });
        return;
      }

      setState((prev) => ({
        items: prev.items,
        status: prev.items.length > 0 ? 'ready' : 'loading',
        error: null,
      }));

      try {
        const body = await apiGet(HINDI_HITS_PATH, {
          query: {
            type: 'movie',
            page: 1,
            limit: 20,
          },
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        const items = readResponse(body);

        cache.set(CACHE_KEY, items);

        setState({
          items,
          status: 'ready',
          error: null,
        });
      } catch (error) {
        if (isAbort(error) || controller.signal.aborted) return;

        setState((prev) => ({
          items: prev.items,
          status: 'error',
          error:
            error instanceof Error
              ? error
              : new Error('Failed to load Hindi Hits.'),
        }));
      }
    };

    loadHindiHits();

    return () => controller.abort();
  }, [retryKey]);

  const retry = useCallback(() => {
    setRetryKey((key) => key + 1);
  }, []);

  return {
    items: state.items,
    status: state.status,
    error: state.error,
    retry,
  };
}