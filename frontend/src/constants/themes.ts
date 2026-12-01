import type { AppTheme } from '@/type/theme';

// ─── Theme Helper ────────────────────────────────────────────────────────────

const defineTheme = <T extends AppTheme>(theme: T) => theme;

// ─── Theme Definitions ──────────────────────────────────────────────────────

const THEME_DEFINITIONS = [
  // 1. CINEMA NOIR — Premium cinematic dark
  defineTheme({
    id: 'dark-knight',
    label: 'Cinema Noir',
    isDark: true,
    colors: {
      background: '#0D0D0F',
      surface: '#171719',
      surfaceElevated: '#222225',
      border: '#333337',
      text: '#F5F3EF',
      textMuted: '#A09D98',
      accent: '#C6A76B',
      accentText: '#17130B',
      accentSoft: 'rgba(198,167,107,0.15)',
      accentGradient: ['#E0C080', '#A98645'],
      rating: '#E5B65C',
      success: '#43C98A',
      danger: '#E65C67',
      overlay: 'rgba(5,5,7,0.82)',
      tabBar: '#111113',
      heroGradient: ['#332A1C', '#0D0D0F'],
    },
  }),

  // 2. GRAND CINEMA — Elegant warm light
  defineTheme({
    id: 'grand-budapest',
    label: 'Grand Cinema',
    isDark: false,
    colors: {
      background: '#F5F0E8',
      surface: '#FFFCF8',
      surfaceElevated: '#FFFFFF',
      border: '#E5DCD1',
      text: '#29232B',
      textMuted: '#786D73',
      accent: '#9B455A',
      accentText: '#FFFFFF',
      accentSoft: 'rgba(155,69,90,0.10)',
      accentGradient: ['#C77D91', '#9B455A'],
      rating: '#D49B35',
      success: '#27865E',
      danger: '#D94A60',
      overlay: 'rgba(41,35,43,0.45)',
      tabBar: '#FFFCF8',
      heroGradient: ['#EAD5D9', '#F5F0E8'],
    },
  }),

  // 3. NEON NOIR — Futuristic electric dark
  defineTheme({
    id: 'neon-noir',
    label: 'Neon Noir',
    isDark: true,
    colors: {
      background: '#080B12',
      surface: '#111722',
      surfaceElevated: '#1B2636',
      border: '#29384E',
      text: '#F2F6FC',
      textMuted: '#97A8BD',
      accent: '#579BFF',
      accentText: '#071323',
      accentSoft: 'rgba(87,155,255,0.15)',
      accentGradient: ['#80BDFF', '#397FE0'],
      rating: '#FFC857',
      success: '#39D6A0',
      danger: '#FF5C70',
      overlay: 'rgba(3,6,12,0.84)',
      tabBar: '#0B1019',
      heroGradient: ['#172E55', '#080B12'],
    },
  }),
] as const;

// ─── Derived Exports ────────────────────────────────────────────────────────

export type ThemeId = (typeof THEME_DEFINITIONS)[number]['id'];

export type ThemePreference = ThemeId | 'system';

export const THEMES = Object.fromEntries(
  THEME_DEFINITIONS.map((theme) => [theme.id, theme]),
) as Record<ThemeId, AppTheme<ThemeId>>;

export const THEME_LIST: AppTheme<ThemeId>[] = [...THEME_DEFINITIONS];

export const THEME_ORDER: ThemeId[] = THEME_DEFINITIONS.map(
  (theme) => theme.id,
);

// ─── Theme Groups ──────────────────────────────────────────────────────────

export const THEME_GROUPS: {
  title: string;
  ids: ThemeId[];
}[] = [
  {
    title: 'CineLogue Themes',
    ids: ['dark-knight', 'grand-budapest', 'neon-noir'],
  },
];

// ─── Defaults ───────────────────────────────────────────────────────────────

export const DEFAULT_DARK_THEME: ThemeId = 'dark-knight';

export const DEFAULT_LIGHT_THEME: ThemeId = 'grand-budapest';