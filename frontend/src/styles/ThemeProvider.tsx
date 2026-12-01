import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { storage } from '@/helpers/storage';
import { DEFAULT_THEME, THEMES } from '@/constants/themes';
import type { ThemeId, ThemePreference } from '@/constants/themes';
import type { AppTheme } from '@/type/theme';

const STORAGE_KEY = 'cinelogue.theme';

type ThemeContextValue = {
  theme: AppTheme<ThemeId>;
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

function isThemeId(value: string | null): value is ThemeId {
  return value !== null &&
    Object.prototype.hasOwnProperty.call(THEMES, value);
}

const LEGACY_THEME_MAP: Record<string, ThemeId> = {
  midnight: 'dark-knight',
  amoled: 'blackout',
  light: 'grand-budapest',
  gold: 'dark-knight',
  aurora: 'blackout',
  crimson: 'raw',
  system: DEFAULT_THEME,
};

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [preference, setPref] = useState<ThemePreference>(DEFAULT_THEME);

  useEffect(() => {
    let alive = true;

    storage.getItem(STORAGE_KEY)
      .then((value) => {
        if (!alive || value === null) return;

        if (isThemeId(value)) {
          setPref(value);
        } else if (LEGACY_THEME_MAP[value]) {
          const migrated = LEGACY_THEME_MAP[value];
          setPref(migrated);
          storage.setItem(STORAGE_KEY, migrated).catch(() => {});
        }
      })
      .catch(() => {
        // Keep the default theme if storage fails.
      });

    return () => {
      alive = false;
    };
  }, []);

  const setPreference = useCallback((newPreference: ThemePreference) => {
    setPref(newPreference);
    storage.setItem(STORAGE_KEY, newPreference).catch(() => {
      // The selection remains active for this session.
    });
  }, []);

  const value = useMemo<ThemeContextValue>(() => ({
    theme: THEMES[preference],
    preference,
    setPreference,
  }), [preference, setPreference]);

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error('useTheme must be used inside <ThemeProvider>');
  }

  return context;
}
