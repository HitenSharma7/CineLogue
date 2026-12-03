
import { useCallback, useEffect, useState } from 'react';
import { getDiscovery } from '@/services/movieService';
import type { TitleSummary } from '@/type/movie';

interface UseMostAnticipatedResult {
  movies: TitleSummary[];
  shows: TitleSummary[];
  moviesLoading: boolean;
  showsLoading: boolean;
  moviesError: string | null;
  showsError: string | null;
  retry: () => void;
}

export function useMostAnticipated(): UseMostAnticipatedResult {
  const [movies, setMovies] = useState<TitleSummary[]>([]);
  const [shows, setShows] = useState<TitleSummary[]>([]);

  const [moviesLoading, setMoviesLoading] = useState(true);
  const [showsLoading, setShowsLoading] = useState(true);

  const [moviesError, setMoviesError] = useState<string | null>(null);
  const [showsError, setShowsError] = useState<string | null>(null);

  const [retryKey, setRetryKey] = useState(0);

  const retry = useCallback(() => {
    setRetryKey((key) => key + 1);
  }, []);

  useEffect(() => {
    const movieController = new AbortController();
    const showController = new AbortController();

    let active = true;

    setMoviesLoading(true);
    setShowsLoading(true);
    setMoviesError(null);
    setShowsError(null);

    async function fetchMovies() {
      try {
        const response = await getDiscovery(
          'anticipated',
          {
            type: 'movie',
            page: 1,
            limit: 20,
          },
          movieController.signal,
        );

        if (!active) return;

        setMovies(response.results);
      } catch (error) {
        if (!active || movieController.signal.aborted) return;

        setMoviesError(
          error instanceof Error
            ? error.message
            : 'Failed to load anticipated movies.',
        );
      } finally {
        if (active) setMoviesLoading(false);
      }
    }

    async function fetchShows() {
      try {
        const response = await getDiscovery(
          'anticipated',
          {
            type: 'series',
            page: 1,
            limit: 20,
          },
          showController.signal,
        );

        if (!active) return;

        setShows(response.results);
      } catch (error) {
        if (!active || showController.signal.aborted) return;

        setShowsError(
          error instanceof Error
            ? error.message
            : 'Failed to load anticipated shows.',
        );
      } finally {
        if (active) setShowsLoading(false);
      }
    }

    fetchMovies();
    fetchShows();

    return () => {
      active = false;
      movieController.abort();
      showController.abort();
    };
  }, [retryKey]);

  return {
    movies,
    shows,
    moviesLoading,
    showsLoading,
    moviesError,
    showsError,
    retry,
  };
}
