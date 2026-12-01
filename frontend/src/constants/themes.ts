import type { AppTheme } from '@/type/theme';

const defineTheme = <T extends AppTheme>(theme: T) => theme;

const THEME_DEFINITIONS = [
  defineTheme({
    id: 'dark-knight',
    label: 'The Dark Knight',
    isDark: true,
    colors: {
      background: '#141414',
      surface: '#202020',
      surfaceElevated: '#292929',
      border: '#383838',
      text: '#F2F2F2',
      textMuted: '#9A9A9A',
      accent: '#8B7BFF',
      accentText: '#FFFFFF',
      accentSoft: 'rgba(139,123,255,0.16)',
      accentGradient: ['#9A8CFF', '#6C55E8'],
      rating: '#FFC857',
      success: '#3DD9A0',
      danger: '#FF5C7A',
      overlay: 'rgba(0,0,0,0.72)',
      tabBar: '#181818',
      heroGradient: ['#302B45', '#141414'],
    },
  }),
  defineTheme({
    id: 'blackout',
    label: 'Blackout',
    isDark: true,
    colors: {
      background: '#000000',
      surface: '#0D0D0D',
      surfaceElevated: '#171717',
      border: '#232323',
      text: '#FFFFFF',
      textMuted: '#8C8C8C',
      accent: '#00D4FF',
      accentText: '#00131A',
      accentSoft: 'rgba(0,212,255,0.14)',
      accentGradient: ['#4DF0FF', '#00B8D4'],
      rating: '#FFD54A',
      success: '#2EE59D',
      danger: '#FF4D4D',
      overlay: 'rgba(0,0,0,0.82)',
      tabBar: '#000000',
      heroGradient: ['#0B2A33', '#000000'],
    },
  }),
  defineTheme({
    id: 'grand-budapest',
    label: 'Grand Budapest',
    isDark: false,
    colors: {
      background: '#F7F5F0',
      surface: '#FFFFFF',
      surfaceElevated: '#FFFFFF',
      border: '#E5E0D8',
      text: '#202020',
      textMuted: '#77736E',
      accent: '#7664D8',
      accentText: '#FFFFFF',
      accentSoft: 'rgba(118,100,216,0.10)',
      accentGradient: ['#9585EA', '#7664D8'],
      rating: '#E8A400',
      success: '#14A870',
      danger: '#E5384F',
      overlay: 'rgba(20,18,26,0.45)',
      tabBar: '#FFFFFF',
      heroGradient: ['#E9E2FF', '#F7F5F0'],
    },
  }),
  defineTheme({
    id: 'smackdown',
    label: 'SmackDown',
    isDark: false,
    colors: {
      background: '#F7F9FC',
      surface: '#FFFFFF',
      surfaceElevated: '#FFFFFF',
      border: '#E1E6ED',
      text: '#20242B',
      textMuted: '#737B87',
      accent: '#1976D2',
      accentText: '#FFFFFF',
      accentSoft: 'rgba(25,118,210,0.10)',
      accentGradient: ['#42A5F5', '#1976D2'],
      rating: '#E8A400',
      success: '#14A870',
      danger: '#E5384F',
      overlay: 'rgba(20,36,55,0.45)',
      tabBar: '#FFFFFF',
      heroGradient: ['#E3F2FD', '#F7F9FC'],
    },
  }),
  defineTheme({
    id: 'raw',
    label: 'RAW',
    isDark: false,
    colors: {
      background: '#F8F8F8',
      surface: '#FFFFFF',
      surfaceElevated: '#FFFFFF',
      border: '#E8E8E8',
      text: '#222222',
      textMuted: '#777777',
      accent: '#E53935',
      accentText: '#FFFFFF',
      accentSoft: 'rgba(229,57,53,0.10)',
      accentGradient: ['#FF625E', '#E53935'],
      rating: '#E8A400',
      success: '#14A870',
      danger: '#C62828',
      overlay: 'rgba(20,20,20,0.45)',
      tabBar: '#FFFFFF',
      heroGradient: ['#FCE8E8', '#F8F8F8'],
    },
  }),
] as const;

export type ThemeId = (typeof THEME_DEFINITIONS)[number]['id'];
export type ThemePreference = ThemeId;

export const THEMES = Object.fromEntries(
  THEME_DEFINITIONS.map((theme) => [theme.id, theme]),
) as Record<ThemeId, AppTheme<ThemeId>>;

export const THEME_LIST: AppTheme<ThemeId>[] = [...THEME_DEFINITIONS];

export const THEME_ORDER: ThemeId[] = THEME_DEFINITIONS.map((theme) => theme.id);

export const DEFAULT_THEME: ThemeId = 'dark-knight';
