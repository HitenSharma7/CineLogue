import type { AppTheme } from '@/type/theme';

const defineTheme = <T extends AppTheme>(theme: T) => theme;

const THEME_DEFINITIONS = [
  defineTheme({
    id: 'dark-knight',
    label: 'Cinema Noir',
    isDark: true,
    colors: {
      background: '#0D0D0F', surface: '#171719', surfaceElevated: '#222225',
      border: '#333337', text: '#F5F3EF', textMuted: '#A09D98',
      accent: '#C6A76B', accentText: '#17130B',
      accentSoft: 'rgba(198,167,107,0.15)', accentGradient: ['#E0C080', '#A98645'],
      rating: '#E5B65C', success: '#43C98A', danger: '#E65C67',
      overlay: 'rgba(5,5,7,0.82)', tabBar: '#111113', heroGradient: ['#332A1C', '#0D0D0F'],
    },
  }),
  defineTheme({
    id: 'blackout',
    label: 'Blackout',
    isDark: true,
    colors: {
      background: '#000000', surface: '#0D0D0D', surfaceElevated: '#171717',
      border: '#232323', text: '#FFFFFF', textMuted: '#8C8C8C',
      accent: '#00D4FF', accentText: '#00131A',
      accentSoft: 'rgba(0,212,255,0.14)', accentGradient: ['#4DF0FF', '#00B8D4'],
      rating: '#FFD54A', success: '#2EE59D', danger: '#FF4D4D',
      overlay: 'rgba(0,0,0,0.82)', tabBar: '#000000', heroGradient: ['#0B2A33', '#000000'],
    },
  }),
  defineTheme({
    id: 'grand-budapest',
    label: 'Grand Cinema',
    isDark: false,
    colors: {
      background: '#F5F0E8', surface: '#FFFCF8', surfaceElevated: '#FFFFFF',
      border: '#E5DCD1', text: '#29232B', textMuted: '#786D73',
      accent: '#9B455A', accentText: '#FFFFFF',
      accentSoft: 'rgba(155,69,90,0.10)', accentGradient: ['#C77D91', '#9B455A'],
      rating: '#D49B35', success: '#27865E', danger: '#D94A60',
      overlay: 'rgba(41,35,43,0.45)', tabBar: '#FFFCF8', heroGradient: ['#EAD5D9', '#F5F0E8'],
    },
  }),
  defineTheme({
    id: 'smackdown',
    label: 'SmackDown',
    isDark: false,
    colors: {
      background: '#F7F9FC', surface: '#FFFFFF', surfaceElevated: '#FFFFFF',
      border: '#E1E6ED', text: '#20242B', textMuted: '#737B87',
      accent: '#1976D2', accentText: '#FFFFFF',
      accentSoft: 'rgba(25,118,210,0.10)', accentGradient: ['#42A5F5', '#1976D2'],
      rating: '#E8A400', success: '#14A870', danger: '#E5384F',
      overlay: 'rgba(20,36,55,0.45)', tabBar: '#FFFFFF', heroGradient: ['#E3F2FD', '#F7F9FC'],
    },
  }),
  defineTheme({
    id: 'raw',
    label: 'RAW',
    isDark: false,
    colors: {
      background: '#F8F8F8', surface: '#FFFFFF', surfaceElevated: '#FFFFFF',
      border: '#E8E8E8', text: '#222222', textMuted: '#777777',
      accent: '#E53935', accentText: '#FFFFFF',
      accentSoft: 'rgba(229,57,53,0.10)', accentGradient: ['#FF625E', '#E53935'],
      rating: '#E8A400', success: '#14A870', danger: '#C62828',
      overlay: 'rgba(20,20,20,0.45)', tabBar: '#FFFFFF', heroGradient: ['#FCE8E8', '#F8F8F8'],
    },
  }),
  defineTheme({
    id: 'neon-noir',
    label: 'Neon Noir',
    isDark: true,
    colors: {
      background: '#080B12', surface: '#111722', surfaceElevated: '#1B2636',
      border: '#29384E', text: '#F2F6FC', textMuted: '#97A8BD',
      accent: '#579BFF', accentText: '#071323',
      accentSoft: 'rgba(87,155,255,0.15)', accentGradient: ['#80BDFF', '#397FE0'],
      rating: '#FFC857', success: '#39D6A0', danger: '#FF5C70',
      overlay: 'rgba(3,6,12,0.84)', tabBar: '#0B1019', heroGradient: ['#172E55', '#080B12'],
    },
  }),
  defineTheme({
    id: 'netflix-red',
    label: 'Netflix Red',
    isDark: true,
    colors: {
      background: '#080808', surface: '#141414', surfaceElevated: '#202020',
      border: '#303030', text: '#F5F5F5', textMuted: '#A3A3A3',
      accent: '#E50914', accentText: '#FFFFFF',
      accentSoft: 'rgba(229,9,20,0.16)', accentGradient: ['#F6121D', '#B00610'],
      rating: '#F5C451', success: '#35B779', danger: '#FF424F',
      overlay: 'rgba(0,0,0,0.82)', tabBar: '#090909', heroGradient: ['#401014', '#080808'],
    },
  }),
  defineTheme({
    id: 'christmas',
    label: 'Christmas Eve',
    isDark: true,
    colors: {
      background: '#061A16', surface: '#0B2821', surfaceElevated: '#12382D',
      border: '#285244', text: '#F4F7F0', textMuted: '#A8BDB1',
      accent: '#D8B86A', accentText: '#172116',
      accentSoft: 'rgba(216,184,106,0.16)', accentGradient: ['#F0D58D', '#B58B42'],
      rating: '#F0CF78', success: '#76C99A', danger: '#D85A62',
      overlay: 'rgba(2,12,9,0.82)', tabBar: '#071F19', heroGradient: ['#1D5A3C', '#061A16'],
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

export const THEME_GROUPS: { title: string; ids: ThemeId[] }[] = [
  { title: 'Cinematic Themes', ids: ['dark-knight', 'blackout', 'neon-noir', 'netflix-red'] },
  { title: 'Seasonal', ids: ['christmas'] },
  { title: 'Light Themes', ids: ['grand-budapest', 'smackdown', 'raw'] },
];

export const DEFAULT_THEME: ThemeId = 'dark-knight';
export const DEFAULT_DARK_THEME: ThemeId = DEFAULT_THEME;
export const DEFAULT_LIGHT_THEME: ThemeId = 'grand-budapest';
