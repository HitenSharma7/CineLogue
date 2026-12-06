
import { useCallback, useEffect, useRef, useState } from 'react';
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

  const getTokenRef = useRef(getToken);
  getTokenRef.current = getToken;

  const [state, setState] = useState<TasteDnaState>({
    status: 'loading',
  });

  const [retryCount, setRetryCount] = useState(0);

  const retry = useCallback(() => {
    setRetryCount((count) => count + 1);
  }, []);

  useEffect(() => {
    if (!isLoaded) {
      return;
    }

    if (!isSignedIn) {
      setState({ status: 'unauthenticated' });
      return;
    }

    const controller = new AbortController();
    let active = true;

    const loadTasteDna = async () => {
      setState({ status: 'loading' });

      try {
        const token = await getTokenRef.current();

        if (!token) {
          throw new Error('Unable to retrieve your authentication session.');
        }

        const data = await getMyTasteDna(token, controller.signal);

        if (active && !controller.signal.aborted) {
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
  }, [isLoaded, isSignedIn, retryCount]);

  return { ...state, retry };
}
