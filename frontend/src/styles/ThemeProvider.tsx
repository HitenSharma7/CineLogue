import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { storage } from '@/helpers/storage';
import { THEMES } from '@/constants/themes';

import type { ThemeId, ThemePreference } from '@/constants/themes';
import type { AppTheme } from '@/type/theme';

const STORAGE_KEY = 'cinelogue.theme';
const DEFAULT_THEME: ThemeId = 'midnight';

type ThemeContextValue = {
  theme: AppTheme<ThemeId>;
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

function isThemeId(value: string | null): value is ThemeId {
  return (
    value !== null &&
    Object.prototype.hasOwnProperty.call(THEMES, value)
  );
}

export function ThemeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [preference, setPref] =
    useState<ThemePreference>(DEFAULT_THEME);

  // Load saved theme preference.
  useEffect(() => {
    let alive = true;

    storage
      .getItem(STORAGE_KEY)
      .then((value) => {
        if (!alive) return;

        // Only accept currently supported themes.
        // Removed themes automatically fall back to Midnight.
        if (isThemeId(value)) {
          setPref(value);
        } else {
          setPref(DEFAULT_THEME);
        }
      })
      .catch(() => {
        // Keep Midnight if storage fails.
      });

    return () => {
      alive = false;
    };
  }, []);

  // Update preference and persist it.
  const setPreference = useCallback(
    (newPreference: ThemePreference) => {
      setPref(newPreference);

      storage
        .setItem(STORAGE_KEY, newPreference)
        .catch(() => {
          // Preference remains active for this session.
        });
    },
    [],
  );

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme: THEMES[preference],
      preference,
      setPreference,
    }),
    [preference, setPreference],
  );

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error(
      'useTheme must be used inside <ThemeProvider>',
    );
  }

  return context;
}