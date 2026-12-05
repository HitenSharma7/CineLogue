
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@clerk/expo';

import { getMyTasteDna } from '@/services/tasteDnaService';
import type { TasteDnaProfile } from '@/type/tasteDna';

type TasteDnaState =
  | { status: 'loading' }
  | { status: 'unauthenticated' }
  | { status: 'ready'; data: TasteDnaProfile }
  | { status: 'error'; message: string };

export function useMyTasteDna() {
  const { getToken, isLoaded, isSignedIn } = useAuth();

  const [state, setState] = useState<TasteDnaState>({
    status: 'loading',
  });

  const [retryCount, setRetryCount] = useState(0);

  const retry = useCallback(() => {
    setRetryCount((count) => count + 1);
  }, []);

  useEffect(() => {
    if (!isLoaded) {
      setState({ status: 'loading' });
      return;
    }

    if (!isSignedIn) {
      setState({ status: 'unauthenticated' });
      return;
    }

    const controller = new AbortController();
    let active = true;

    setState({ status: 'loading' });

    const loadTasteDna = async () => {
      try {
        const token = await getToken();

        if (!token) {
          throw new Error('Unable to retrieve your authentication session.');
        }

        const data = await getMyTasteDna(token, controller.signal);

        if (active) {
          setState({ status: 'ready', data });
        }
      } catch (error) {
        if (!active || controller.signal.aborted) {
          return;
        }

        setState({
          status: 'error',
          message:
            error instanceof Error
              ? error.message
              : 'Unable to load your Taste DNA profile.',
        });
      }
    };

    void loadTasteDna();

    return () => {
      active = false;
      controller.abort();
    };
  }, [getToken, isLoaded, isSignedIn, retryCount]);

  return { ...state, retry };
}
