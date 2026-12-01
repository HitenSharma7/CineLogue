import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { storage } from '@/helpers/storage';
import { THEMES, DEFAULT_DARK_THEME } from '@/constants/themes';

import type { ThemeId } from '@/constants/themes';
import type { AppTheme } from '@/type/theme';

// ─── Constants ────────────────────────────────────────────────────────────────

const STORAGE_KEY = 'cinelogue.theme';

// ─── Types ───────────────────────────────────────────────────────────────────

type ThemeContextValue = {
  theme: AppTheme<ThemeId>;
  setTheme: (themeId: ThemeId) => void;
};

// ─── Context ─────────────────────────────────────────────────────────────────

const ThemeContext = createContext<ThemeContextValue | null>(null);

// ─── Provider ────────────────────────────────────────────────────────────────

export function ThemeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [themeId, setThemeId] = useState<ThemeId>(DEFAULT_DARK_THEME);

  // Restore the saved theme on app launch.
  useEffect(() => {
    let isMounted = true;

    const loadTheme = async () => {
      try {
        const savedTheme = await storage.getItem(STORAGE_KEY);

        if (
          isMounted &&
          savedTheme !== null &&
          Object.prototype.hasOwnProperty.call(THEMES, savedTheme)
        ) {
          setThemeId(savedTheme as ThemeId);
        }
      } catch {
        // Fall back to the default theme.
      }
    };

    loadTheme();

    return () => {
      isMounted = false;
    };
  }, []);

  // Change and persist the selected theme.
  const setTheme = useCallback((newThemeId: ThemeId) => {
    setThemeId(newThemeId);

    storage.setItem(STORAGE_KEY, newThemeId).catch(() => {
      // The selected theme remains active for this session.
    });
  }, []);

  // Memoize the context value to prevent unnecessary updates.
  const value = useMemo<ThemeContextValue>(
    () => ({
      theme: THEMES[themeId],
      setTheme,
    }),
    [themeId, setTheme],
  );

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

// ─── Hook ────────────────────────────────────────────────────────────────────

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);

  if (context === null) {
    throw new Error('useTheme must be used inside <ThemeProvider>');
  }

  return context;
}