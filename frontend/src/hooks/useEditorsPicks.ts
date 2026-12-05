
import { useCallback, useEffect, useRef, useState } from 'react';
import { isAbort } from '@/services/apiClient';
import { getTitleDetails } from '@/services/movieService';
import type { PickConfig } from '@/config/editorsPicks';
import type { TitleDetails } from '@/type/movie';

/** Successful lookups survive tab switches, so Home/Discover never refetch them. */
const cache = new Map<string, TitleDetails>();
const CONCURRENCY = 3;

const keyOf = (p: PickConfig) => `${p.id}:${p.type ?? ''}`;

export type PicksStatus = 'loading' | 'ready' | 'error';

export function useEditorsPicks(picks: readonly PickConfig[]) {
  // Stable dependency: changes only when the actual pick IDs/types change.
  const picksKey = picks.map(keyOf).join('|');

  // Keep the latest config available without depending on the array reference.
  const picksRef = useRef(picks);
  picksRef.current = picks;

  const cached = () =>
    picksRef.current
      .map((p) => cache.get(keyOf(p)))
      .filter((d): d is TitleDetails => d !== undefined);

  const [items, setItems] = useState<TitleDetails[]>(cached);
  const [done, setDone] = useState(() =>
    picks.every((p) => cache.has(keyOf(p)))
  );
  const [error, setError] = useState<Error | null>(null);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    const currentPicks = picksRef.current;
    const ctrl = new AbortController();

    const slots: (TitleDetails | undefined)[] = currentPicks.map(
      (p) => cache.get(keyOf(p))
    );

    const publish = () => {
      const nextItems = slots.filter(
        (d): d is TitleDetails => d !== undefined
      );

      setItems((previous) => {
        const unchanged =
          previous.length === nextItems.length &&
          previous.every((item, index) => item === nextItems[index]);

        return unchanged ? previous : nextItems;
      });
    };

    const pending = currentPicks
      .map((p, i) => ({ p, i }))
      .filter(({ p }) => !cache.has(keyOf(p)));

    setError(null);
    publish();

    if (pending.length === 0) {
      setDone(true);
      return () => ctrl.abort();
    }

    setDone(false);

    let next = 0;
    let lastError: Error | null = null;

    const worker = async () => {
      while (!ctrl.signal.aborted) {
        const job = pending[next++];
        if (!job) return;

        try {
          const details = await getTitleDetails(job.p, ctrl.signal);

          if (ctrl.signal.aborted) return;

          cache.set(keyOf(job.p), details);
          slots[job.i] = details;
          publish();
        } catch (e) {
          if (isAbort(e) || ctrl.signal.aborted) return;

          lastError =
            e instanceof Error ? e : new Error('Failed to load.');
        }
      }
    };

    Promise.all(
      Array.from(
        { length: Math.min(CONCURRENCY, pending.length) },
        () => worker()
      )
    ).then(() => {
      if (ctrl.signal.aborted) return;

      setError(lastError);
      setDone(true);
    });

    return () => ctrl.abort();
  }, [picksKey, nonce]);

  const retry = useCallback(() => {
    setNonce((n) => n + 1);
  }, []);

  const status: PicksStatus =
    items.length > 0
      ? 'ready'
      : done
        ? error
          ? 'error'
          : 'ready'
        : 'loading';

  return {
    status,
    items,
    error: items.length === 0 ? error : null,
    retry,
  };
}
