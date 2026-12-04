
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { storage } from '@/helpers/storage';
import {
  DEFAULT_THEME,
  THEMES,
} from '@/constants/themes';

import type {
  ThemeId,
  ThemePreference,
} from '@/constants/themes';

import type { AppTheme } from '@/type/theme';

const STORAGE_KEY = 'cinelogue.theme';

type ThemeContextValue = {
  theme: AppTheme<ThemeId>;
  setTheme: (themeId: ThemeId) => void;
  preference: ThemePreference;
  setPreference: (themeId: ThemePreference) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

const LEGACY_THEME_MAP: Record<string, ThemeId> = {
  midnight: 'dark-knight',
  amoled: 'blackout',
  light: 'grand-budapest',
  gold: 'dark-knight',
  aurora: 'blackout',
  crimson: 'raw',
  system: DEFAULT_THEME,
};

function isThemeId(value: string): value is ThemeId {
  return Object.prototype.hasOwnProperty.call(THEMES, value);
}

export function ThemeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [themeId, setThemeId] = useState<ThemeId>(DEFAULT_THEME);

  useEffect(() => {
    let isMounted = true;

    const loadTheme = async () => {
      try {
        const savedTheme = await storage.getItem(STORAGE_KEY);

        if (!isMounted || savedTheme === null) {
          return;
        }

        if (isThemeId(savedTheme)) {
          setThemeId(savedTheme);
          return;
        }

        const migratedTheme = LEGACY_THEME_MAP[savedTheme];

        if (migratedTheme) {
          setThemeId(migratedTheme);

          await storage.setItem(STORAGE_KEY, migratedTheme);
        }
      } catch {
        // Keep the default theme if storage fails.
      }
    };

    loadTheme();

    return () => {
      isMounted = false;
    };
  }, []);

  const setTheme = useCallback((newThemeId: ThemeId) => {
    setThemeId(newThemeId);

    storage.setItem(STORAGE_KEY, newThemeId).catch(() => {
      // Keep the selected theme active for this session.
    });
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme: THEMES[themeId] ?? THEMES[DEFAULT_THEME],
      setTheme,
      preference: themeId,
      setPreference: setTheme,
    }),
    [themeId, setTheme],
  );

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);

  if (context === null) {
    throw new Error('useTheme must be used inside <ThemeProvider>');
  }

  return context;
}
