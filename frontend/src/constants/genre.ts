
import type { ImageSourcePropType } from 'react-native';

import { darken, lighten } from '@/utils/color';

export type ArtKind =
  | 'rings'
  | 'stripes'
  | 'orbit'
  | 'sun'
  | 'bars'
  | 'venn'
  | 'diamonds'
  | 'dots'
  | 'crescent'
  | 'chevrons';

export type Genre = {
  slug: string;
  name: string;
  description: string;
  accent: string;
  image?: ImageSourcePropType;
  art: ArtKind;
  variant: 0 | 1 | 2;
};

export type Mood = {
  key: string;
  label: string;
  hint: string;
  genreSlug: string;
};

export type Palette = {
  base: string;
  mid: string;
  deep: string;
  light: string;
  glow: string;
};

// All 36 genre artworks
const GENRE_IMAGES: Record<string, ImageSourcePropType> = {
  action: require('../../assets/images/genres/action.png'),
  adventure: require('../../assets/images/genres/adventure.png'),
  animation: require('../../assets/images/genres/animation.png'),
  anime: require('../../assets/images/genres/anime.png'),
  biography: require('../../assets/images/genres/biography.png'),
  children: require('../../assets/images/genres/children.png'),
  comedy: require('../../assets/images/genres/comedy.png'),
  crime: require('../../assets/images/genres/crime.png'),
  documentary: require('../../assets/images/genres/documentary.png'),
  donghua: require('../../assets/images/genres/donghua.png'),
  drama: require('../../assets/images/genres/drama.png'),
  family: require('../../assets/images/genres/family.png'),
  fantasy: require('../../assets/images/genres/fantasy.png'),
  'game-show': require('../../assets/images/genres/game-show.png'),
  history: require('../../assets/images/genres/history.png'),
  holiday: require('../../assets/images/genres/holiday.png'),
  'home-and-garden': require('../../assets/images/genres/home-and-garden.png'),
  horror: require('../../assets/images/genres/horror.png'),
  'mini-series': require('../../assets/images/genres/mini-series.png'),
  music: require('../../assets/images/genres/music.png'),
  musical: require('../../assets/images/genres/musical.png'),
  mystery: require('../../assets/images/genres/mystery.png'),
  news: require('../../assets/images/genres/news.png'),
  reality: require('../../assets/images/genres/reality.png'),
  romance: require('../../assets/images/genres/romance.png'),
  'science-fiction': require('../../assets/images/genres/science-fiction.png'),
  short: require('../../assets/images/genres/short.png'),
  soap: require('../../assets/images/genres/soap.png'),
  'special-interest': require('../../assets/images/genres/special-interest.png'),
  'sporting-event': require('../../assets/images/genres/sporting-event.png'),
  superhero: require('../../assets/images/genres/superhero.png'),
  suspense: require('../../assets/images/genres/suspense.png'),
  'talk-show': require('../../assets/images/genres/talk-show.png'),
  thriller: require('../../assets/images/genres/thriller.png'),
  war: require('../../assets/images/genres/war.png'),
  western: require('../../assets/images/genres/western.png'),
};

export const GENRES: readonly Genre[] = [
  {
    slug: 'action',
    name: 'Action',
    description: 'Adrenaline-fuelled adventures',
    accent: '#9D3B32',
    image: GENRE_IMAGES.action,
    art: 'chevrons',
    variant: 0,
  },
  {
    slug: 'adventure',
    name: 'Adventure',
    description: 'Explore the unknown',
    accent: '#326C63',
    image: GENRE_IMAGES.adventure,
    art: 'orbit',
    variant: 1,
  },
  {
    slug: 'animation',
    name: 'Animation',
    description: 'Animated worlds and stories',
    accent: '#7653A5',
    image: GENRE_IMAGES.animation,
    art: 'dots',
    variant: 0,
  },
  {
    slug: 'anime',
    name: 'Anime',
    description: 'Japanese animation and storytelling',
    accent: '#A44C83',
    image: GENRE_IMAGES.anime,
    art: 'crescent',
    variant: 1,
  },
  {
    slug: 'biography',
    name: 'Biography',
    description: 'Lives of remarkable people',
    accent: '#98704D',
    image: GENRE_IMAGES.biography,
    art: 'stripes',
    variant: 0,
  },
  {
    slug: 'children',
    name: 'Children',
    description: 'Stories for younger audiences',
    accent: '#688347',
    image: GENRE_IMAGES.children,
    art: 'sun',
    variant: 1,
  },
  {
    slug: 'comedy',
    name: 'Comedy',
    description: 'Stories that make you laugh',
    accent: '#A76A27',
    image: GENRE_IMAGES.comedy,
    art: 'sun',
    variant: 1,
  },
  {
    slug: 'crime',
    name: 'Crime',
    description: 'Criminal minds and investigations',
    accent: '#515D78',
    image: GENRE_IMAGES.crime,
    art: 'rings',
    variant: 0,
  },
  {
    slug: 'documentary',
    name: 'Documentary',
    description: 'Real people and real stories',
    accent: '#397A80',
    image: GENRE_IMAGES.documentary,
    art: 'bars',
    variant: 0,
  },
  {
    slug: 'donghua',
    name: 'Donghua',
    description: 'Chinese animation and fantasy',
    accent: '#416B91',
    image: GENRE_IMAGES.donghua,
    art: 'orbit',
    variant: 2,
  },
  {
    slug: 'drama',
    name: 'Drama',
    description: 'Stories driven by emotion',
    accent: '#87465B',
    image: GENRE_IMAGES.drama,
    art: 'venn',
    variant: 1,
  },
  {
    slug: 'family',
    name: 'Family',
    description: 'Stories for everyone',
    accent: '#688347',
    image: GENRE_IMAGES.family,
    art: 'sun',
    variant: 0,
  },
  {
    slug: 'fantasy',
    name: 'Fantasy',
    description: 'Worlds beyond imagination',
    accent: '#6250A0',
    image: GENRE_IMAGES.fantasy,
    art: 'orbit',
    variant: 2,
  },
  {
    slug: 'game-show',
    name: 'Game Show',
    description: 'Competition, challenges and entertainment',
    accent: '#8C5AB2',
    image: GENRE_IMAGES['game-show'],
    art: 'diamonds',
    variant: 0,
  },
  {
    slug: 'history',
    name: 'History',
    description: 'Stories from the past',
    accent: '#866743',
    image: GENRE_IMAGES.history,
    art: 'stripes',
    variant: 1,
  },
  {
    slug: 'holiday',
    name: 'Holiday',
    description: 'Festive and seasonal stories',
    accent: '#A34F43',
    image: GENRE_IMAGES.holiday,
    art: 'dots',
    variant: 1,
  },
  {
    slug: 'home-and-garden',
    name: 'Home And Garden',
    description: 'Homes, gardens and lifestyle',
    accent: '#66805A',
    image: GENRE_IMAGES['home-and-garden'],
    art: 'sun',
    variant: 2,
  },
  {
    slug: 'horror',
    name: 'Horror',
    description: 'Enter the world of fear',
    accent: '#673A48',
    image: GENRE_IMAGES.horror,
    art: 'crescent',
    variant: 2,
  },
  {
    slug: 'mini-series',
    name: 'Mini Series',
    description: 'Limited stories told in episodes',
    accent: '#53617C',
    image: GENRE_IMAGES['mini-series'],
    art: 'bars',
    variant: 1,
  },
  {
    slug: 'music',
    name: 'Music',
    description: 'Stories powered by music',
    accent: '#7352A0',
    image: GENRE_IMAGES.music,
    art: 'orbit',
    variant: 0,
  },
  {
    slug: 'musical',
    name: 'Musical',
    description: 'Stories told through song and dance',
    accent: '#A65A75',
    image: GENRE_IMAGES.musical,
    art: 'dots',
    variant: 2,
  },
  {
    slug: 'mystery',
    name: 'Mystery',
    description: 'Uncover hidden secrets',
    accent: '#515D78',
    image: GENRE_IMAGES.mystery,
    art: 'diamonds',
    variant: 0,
  },
  {
    slug: 'news',
    name: 'News',
    description: 'Current events and journalism',
    accent: '#397D91',
    image: GENRE_IMAGES.news,
    art: 'bars',
    variant: 2,
  },
  {
    slug: 'reality',
    name: 'Reality',
    description: 'Unscripted real-life entertainment',
    accent: '#8A674E',
    image: GENRE_IMAGES.reality,
    art: 'rings',
    variant: 2,
  },
  {
    slug: 'romance',
    name: 'Romance',
    description: 'Stories of love and connection',
    accent: '#A84F75',
    image: GENRE_IMAGES.romance,
    art: 'venn',
    variant: 0,
  },
  {
    slug: 'science-fiction',
    name: 'Science Fiction',
    description: 'Beyond the boundaries of reality',
    accent: '#397D91',
    image: GENRE_IMAGES['science-fiction'],
    art: 'orbit',
    variant: 1,
  },
  {
    slug: 'short',
    name: 'Short',
    description: 'Compact stories with impact',
    accent: '#98704D',
    image: GENRE_IMAGES.short,
    art: 'stripes',
    variant: 2,
  },
  {
    slug: 'soap',
    name: 'Soap',
    description: 'Long-running serial storytelling',
    accent: '#936D55',
    image: GENRE_IMAGES.soap,
    art: 'venn',
    variant: 2,
  },
  {
    slug: 'special-interest',
    name: 'Special Interest',
    description: 'Stories for niche interests',
    accent: '#547B8C',
    image: GENRE_IMAGES['special-interest'],
    art: 'diamonds',
    variant: 1,
  },
  {
    slug: 'sporting-event',
    name: 'Sporting Event',
    description: 'Live sports and major competitions',
    accent: '#467B54',
    image: GENRE_IMAGES['sporting-event'],
    art: 'chevrons',
    variant: 1,
  },
  {
    slug: 'superhero',
    name: 'Superhero',
    description: 'Heroes, powers and epic battles',
    accent: '#416A9D',
    image: GENRE_IMAGES.superhero,
    art: 'chevrons',
    variant: 2,
  },
  {
    slug: 'suspense',
    name: 'Suspense',
    description: 'Tension and anticipation',
    accent: '#596078',
    image: GENRE_IMAGES.suspense,
    art: 'crescent',
    variant: 0,
  },
  {
    slug: 'talk-show',
    name: 'Talk Show',
    description: 'Conversations, interviews and guests',
    accent: '#7C5B91',
    image: GENRE_IMAGES['talk-show'],
    art: 'rings',
    variant: 1,
  },
  {
    slug: 'thriller',
    name: 'Thriller',
    description: 'Suspense at every turn',
    accent: '#A45C36',
    image: GENRE_IMAGES.thriller,
    art: 'rings',
    variant: 1,
  },
  {
    slug: 'war',
    name: 'War',
    description: 'Stories of conflict and courage',
    accent: '#68734B',
    image: GENRE_IMAGES.war,
    art: 'chevrons',
    variant: 2,
  },
  {
    slug: 'western',
    name: 'Western',
    description: 'Tales of the wild frontier',
    accent: '#A16C3D',
    image: GENRE_IMAGES.western,
    art: 'stripes',
    variant: 0,
  },
];

export const GENRE_BY_SLUG: Record<string, Genre> = Object.fromEntries(
  GENRES.map((genre) => [genre.slug, genre]),
);

export const MOODS: readonly Mood[] = [
  {
    key: 'family',
    label: 'Family night',
    hint: 'Something everyone can enjoy',
    genreSlug: 'family',
  },
  {
    key: 'truth',
    label: 'Based on truth',
    hint: 'Real people and remarkable events',
    genreSlug: 'history',
  },
  {
    key: 'escape',
    label: 'Escape reality',
    hint: 'Discover worlds beyond imagination',
    genreSlug: 'fantasy',
  },
  {
    key: 'adrenaline',
    label: 'Need adrenaline',
    hint: 'Fast-paced action and excitement',
    genreSlug: 'action',
  },
  {
    key: 'mind-games',
    label: 'Mind games',
    hint: 'Mysteries that keep you thinking',
    genreSlug: 'mystery',
  },
  {
    key: 'scares',
    label: 'Something scary',
    hint: 'For a darker movie night',
    genreSlug: 'horror',
  },
];

/**
 * Creates a consistent colour palette from a genre accent.
 */
const paletteCache = new Map<string, Palette>();

export function paletteOf(accent: string): Palette {
  const cached = paletteCache.get(accent);

  if (cached) {
    return cached;
  }

  const palette: Palette = {
    base: accent,
    mid: darken(accent, 0.2),
    deep: darken(accent, 0.58),
    light: lighten(accent, 0.72),
    glow: lighten(accent, 0.28),
  };

  paletteCache.set(accent, palette);

  return palette;
}

/**
 * Returns five featured genres, rotating deterministically each day.
 */
export function getFeatured(date: Date = new Date()): Genre[] {
  const start = Date.UTC(date.getFullYear(), 0, 0);
  const today = Date.UTC(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  );

  const dayOfYear = Math.floor((today - start) / 86_400_000);
  const offset = dayOfYear % GENRES.length;

  return Array.from(
    { length: 5 },
    (_, index) => GENRES[(offset + index) % GENRES.length],
  );
}

/**
 * Deterministic genre of the day, rotating daily.
 */
export function genreOfTheDay(date: Date = new Date()): Genre {
  const start = Date.UTC(date.getFullYear(), 0, 0);
  const today = Date.UTC(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  );

  const dayOfYear = Math.floor((today - start) / 86_400_000);

  return GENRES[dayOfYear % GENRES.length];
}
