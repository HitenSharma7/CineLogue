import React, { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Animated,
  BackHandler,
  Easing,
  Pressable,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useRouter } from 'expo-router';

import { AppText } from '@/components/AppText';
import { Screen } from '@/components/Screen';
import { FeaturedCarousel } from '@/components/browse/Featuredcarousel';
import { GenreCard, GenreHero } from '@/components/browse/Genrecard';
import { ArrowGlyph, Orb, SearchGlyph, Sparkle } from '@/components/browse/Glyphs';
import { Gradient } from '@/components/browse/Gradient';
import { MoodChip } from '@/components/browse/Moodchip';
import { PressableScale } from '@/components/browse/Pressablescale';
import { MoviePoster } from '@/components/MoviePoster';
import { SegmentedControl } from '@/components/browse/Segmentedcontrol';
import { SparkleField } from '@/components/browse/Sparklefield';
import {
  GENRES,
  GENRE_BY_SLUG,
  MOODS,
  getFeatured,
  paletteOf,
  type Genre,
  type Mood,
} from '@/constants/genre';
import { MIN_TOUCH_TARGET, SPACING } from '@/constants/layout';
import { display, eyebrow, fitDisplay, tabular } from '@/constants/typography';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useResponsive } from '@/hooks/useResponsive';
import { useTheme } from '@/styles/ThemeProvider';
import { withAlpha } from '@/utils/color';
import { getGenres, getTitlesByGenre, detailsRouteParams } from '@/services/movieService';
import type { GenreSummary, GenreTitlesResponse } from '@/services/movieService';
import type { TitleSummary } from '@/type/movie';

type MediaFilter = 'all' | 'movie' | 'series';

const FILTERS: readonly { key: MediaFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'movie', label: 'Movies' },
  { key: 'series', label: 'Series' },
];

const GAP = SPACING.md;
const MAX_CONTENT_WIDTH = 1080;
const PAGE_SIZE = 20;
/** Every genre card shares one shape: height as a multiple of width. Uniform tiles read as calm and premium. */
const CARD_RATIO = 1.22;
const POSTER_RATIO = 1.5;
const GLOW_HEIGHT = 560;
const FALLBACK_ACCENTS = ['#8B5CF6', '#EC4899', '#06B6D4', '#F59E0B', '#22C55E', '#F97316'];

/* -------------------------------------------------------------------------- */
/* Local building blocks                                                      */
/* -------------------------------------------------------------------------- */

/**
 * Split a list into rows of `size`. Grids are built from explicit rows instead of flexWrap,
 * because an exact-fit row can wrap early from sub-pixel rounding and leave a lonely column.
 */
function chunk<T>(items: readonly T[], size: number): T[][] {
  const rows: T[][] = [];
  const n = Math.max(1, size);
  for (let i = 0; i < items.length; i += n) rows.push(items.slice(i, i + n));
  return rows;
}

/** Fade + rise on mount. Remounting via `key` replays it, which gives view transitions. */
function Enter({
  children,
  style,
  delay = 0,
  distance = 16,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  delay?: number;
  distance?: number;
}) {
  const reduced = useReducedMotion();
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduced) {
      progress.setValue(1);
      return;
    }
    const anim = Animated.timing(progress, {
      toValue: 1,
      duration: 420,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [progress, reduced, delay]);

  return (
    <Animated.View
      style={[
        {
          opacity: progress,
          transform: [
            { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] }) },
            { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.97, 1] }) },
          ],
        },
        style,
      ]}
    >
      {children}
    </Animated.View>
  );
}

/** Soft pulsing placeholder used while titles load. */
function Skeleton({ width, height, radius = 14 }: { width: number; height: number; radius?: number }) {
  const { theme } = useTheme();
  const reduced = useReducedMotion();
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, reduced]);

  return (
    <Animated.View
      style={{
        width,
        height,
        borderRadius: radius,
        backgroundColor: withAlpha(theme.colors.text, 0.08),
        borderWidth: 1,
        borderColor: withAlpha(theme.colors.text, 0.06),
        opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] }),
      }}
    />
  );
}

function SectionHeader({ eyebrowText, title, trailing }: { eyebrowText: string; title: string; trailing?: string }) {
  const { theme } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: SPACING.md }}>
      <View style={{ flexShrink: 1, gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View
            style={{
              width: 18,
              height: 3,
              borderRadius: 2,
              backgroundColor: theme.colors.accent,
            }}
          />
          <AppText color={theme.colors.accent} style={eyebrow(10.5)}>
            {eyebrowText}
          </AppText>
        </View>
        <AppText accessibilityRole="header" numberOfLines={2} maxFontSizeMultiplier={1.2} style={display(30)}>
          {title}
        </AppText>
      </View>
      {trailing ? (
        <View
          style={{
            minWidth: 44,
            paddingHorizontal: 14,
            paddingVertical: 6,
            borderRadius: 999,
            alignItems: 'center',
            backgroundColor: withAlpha(theme.colors.accent, 0.12),
            borderWidth: 1,
            borderColor: withAlpha(theme.colors.accent, 0.35),
          }}
        >
          <AppText color={theme.colors.accent} style={[{ fontSize: 15, fontWeight: '800' }, tabular]}>
            {trailing}
          </AppText>
        </View>
      ) : null}
    </View>
  );
}

/** Horizontal rail that bleeds to the screen edges while content still aligns to the gutter. */
function Rail({ gutter, children }: { gutter: number; children: ReactNode }) {
  return (
    <Animated.ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      decelerationRate="fast"
      style={{ marginHorizontal: -gutter }}
      contentContainerStyle={{ paddingHorizontal: gutter, gap: SPACING.sm + 2 }}
    >
      {children}
    </Animated.ScrollView>
  );
}

function GlassButton({
  onPress,
  label,
  size = 48,
  tint,
  children,
}: {
  onPress: () => void;
  label: string;
  size?: number;
  tint?: string;
  children: ReactNode;
}) {
  const { theme } = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: withAlpha(tint ?? theme.colors.text, tint ? 0.16 : 0.07),
        borderWidth: 1,
        borderColor: withAlpha(tint ?? theme.colors.text, tint ? 0.5 : 0.16),
        shadowColor: tint ?? '#000',
        shadowOpacity: tint ? 0.45 : 0.2,
        shadowRadius: 14,
        shadowOffset: { width: 0, height: 6 },
        elevation: 6,
      }}
      contentStyle={{ alignItems: 'center', justifyContent: 'center' }}
    >
      {children}
    </PressableScale>
  );
}

/** A sparkle that turns slowly. The "surprise me" affordance. */
function SpinSparkle({ color, size = 22 }: { color: string; size?: number }) {
  const reduced = useReducedMotion();
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(
      Animated.timing(spin, { toValue: 1, duration: 7000, easing: Easing.linear, useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [reduced, spin]);

  return (
    <Animated.View
      style={{ transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}
    >
      <Sparkle size={size} color={color} />
    </Animated.View>
  );
}

function GenrePill({ genre, onPress }: { genre: Genre; onPress: (g: Genre) => void }) {
  const { theme } = useTheme();
  const pal = paletteOf(genre.accent);
  return (
    <PressableScale
      onPress={() => onPress(genre)}
      accessibilityRole="button"
      accessibilityLabel={`Open ${genre.name}`}
      style={{
        borderRadius: 999,
        backgroundColor: withAlpha(pal.base, 0.14),
        borderWidth: 1,
        borderColor: withAlpha(pal.glow, 0.36),
      }}
      contentStyle={{
        minHeight: MIN_TOUCH_TARGET + 4,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingLeft: 8,
        paddingRight: 18,
      }}
    >
      <Orb size={28} color={pal.glow} />
      <AppText color={theme.colors.text} maxFontSizeMultiplier={1.2} style={{ fontWeight: '700' }}>
        {genre.name}
      </AppText>
    </PressableScale>
  );
}

/** Friendly inline message with an optional action, used for empty and error states. */
function StateCard({
  title,
  body,
  actionLabel,
  onAction,
}: {
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { theme } = useTheme();
  return (
    <View
      style={{
        padding: SPACING.lg,
        borderRadius: 24,
        alignItems: 'center',
        gap: 10,
        backgroundColor: withAlpha(theme.colors.text, 0.05),
        borderWidth: 1,
        borderColor: withAlpha(theme.colors.text, 0.12),
      }}
    >
      <Sparkle size={20} color={theme.colors.accent} />
      <AppText color={theme.colors.text} style={{ fontWeight: '800', fontSize: 16, textAlign: 'center' }}>
        {title}
      </AppText>
      <AppText color={theme.colors.textMuted} style={{ fontSize: 14, lineHeight: 20, textAlign: 'center' }}>
        {body}
      </AppText>
      {actionLabel && onAction ? (
        <PressableScale
          onPress={onAction}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          style={{
            marginTop: 6,
            borderRadius: 22,
            borderWidth: 1,
            borderColor: withAlpha(theme.colors.accent, 0.5),
            backgroundColor: withAlpha(theme.colors.accent, 0.14),
          }}
          contentStyle={{ minHeight: 44, paddingHorizontal: 22, alignItems: 'center', justifyContent: 'center' }}
        >
          <AppText color={theme.colors.text} style={{ fontWeight: '700' }}>
            {actionLabel}
          </AppText>
        </PressableScale>
      ) : null}
    </View>
  );
}

function greetingFor(hour: number): string {
  if (hour < 5) return 'Up late?';
  if (hour < 12) return 'Good morning.';
  if (hour < 17) return 'Good afternoon.';
  if (hour < 22) return 'Good evening.';
  return 'Night owl mode.';
}

function toVisualGenre(item: GenreSummary, index: number): Genre {
  const existing = GENRE_BY_SLUG[item.slug];
  if (existing) return { ...existing, name: item.name };

  return {
    slug: item.slug,
    name: item.name,
    description: `Explore the best of ${item.name.toLowerCase()}.`,
    accent: FALLBACK_ACCENTS[index % FALLBACK_ACCENTS.length],
    art: 'rings',
    variant: (index % 3) as 0 | 1 | 2,
  };
}

function titleKey(item: TitleSummary): string {
  return `${item.type ?? 'title'}:${item.ids.imdb ?? (item.ids.tmdb !== null ? String(item.ids.tmdb) : item.title)}`;
}

/* -------------------------------------------------------------------------- */
/* Screen                                                                     */
/* -------------------------------------------------------------------------- */

export function BrowseScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const r = useResponsive();

  const scrollRef = useRef<React.ComponentRef<typeof Animated.ScrollView> | null>(null);
  const scrollY = useRef(new Animated.Value(0)).current;
  const scrollX = useRef(new Animated.Value(0)).current;

  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [filter, setFilter] = useState<MediaFilter>('all');
  const [measuredWidth, setMeasuredWidth] = useState<number | null>(null);
  const [genres, setGenres] = useState<Genre[]>([...GENRES]);
  const [genresLoading, setGenresLoading] = useState(true);
  const [genresError, setGenresError] = useState<string | null>(null);
  const [titles, setTitles] = useState<TitleSummary[]>([]);
  const [titlesLoading, setTitlesLoading] = useState(false);
  const [titlesError, setTitlesError] = useState<string | null>(null);
  const [genrePage, setGenrePage] = useState(1);
  const [genreResponse, setGenreResponse] = useState<GenreTitlesResponse | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const greeting = useMemo(() => greetingFor(new Date().getHours()), []);

  const genresBySlug = useMemo(
    () => Object.fromEntries(genres.map((genre) => [genre.slug, genre])) as Record<string, Genre>,
    [genres],
  );
  const selectedGenre = selectedSlug ? genresBySlug[selectedSlug] ?? null : null;
  const selectedPal = selectedGenre ? paletteOf(selectedGenre.accent) : null;
  const featured = useMemo(() => {
    const curated = getFeatured().map((genre) => genresBySlug[genre.slug]).filter(Boolean);
    const combined = [...curated, ...genres.filter((genre) => !curated.some((item) => item.slug === genre.slug))];
    return combined.slice(0, 5);
  }, [genres, genresBySlug]);

  /* ---- layout maths: measured from the real container, not the window ---- */
  const containerWidth = measuredWidth ?? Math.min(r.width, MAX_CONTENT_WIDTH);
  const available = Math.max(240, containerWidth - r.gutter * 2);

  const minCard = r.isTablet ? 200 : 150;
  const columns = Math.max(2, Math.floor((available + GAP) / (minCard + GAP)));
  const cardWidth = Math.floor((available - GAP * (columns - 1)) / columns);

  const posterColumns = Math.min(6, Math.max(3, Math.floor((available + GAP) / (112 + GAP))));
  const posterWidth = Math.floor((available - GAP * (posterColumns - 1)) / posterColumns);

  const featW = Math.round(Math.min(Math.max(containerWidth * 0.72, 250), 400));
  const featH = Math.round(featW * (r.isTablet ? 1.2 : 1.36));
  const featSnap = featW + GAP;

  const heroH = Math.round(Math.min(Math.max(available * 0.92, 320), 480));

  const genreRows = useMemo(
    () => chunk(genres.map((genre, index) => ({ genre, index })), columns),
    [genres, columns],
  );
  const posterRows = useMemo(() => chunk(titles, posterColumns), [titles, posterColumns]);
  const skeletonCount = posterColumns * 2;
  const skeletonRows = useMemo(
    () => chunk(Array.from({ length: skeletonCount }, (_, i) => i), posterColumns),
    [skeletonCount, posterColumns],
  );

  useEffect(() => {
    const controller = new AbortController();
    setGenresLoading(true);
    setGenresError(null);

    getGenres('all', controller.signal)
      .then((catalogue) => {
        const unique = new Map<string, GenreSummary>();
        [...catalogue.movies, ...catalogue.shows].forEach((genre) => {
          if (!unique.has(genre.slug)) unique.set(genre.slug, genre);
        });
        const liveGenres = Array.from(unique.values()).map(toVisualGenre);
        if (liveGenres.length) setGenres(liveGenres);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setGenresError(error instanceof Error ? error.message : 'Could not load genres.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setGenresLoading(false);
      });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!selectedGenre) {
      setTitles([]);
      setGenreResponse(null);
      setTitlesError(null);
      setTitlesLoading(false);
      return;
    }

    const controller = new AbortController();
    setTitlesLoading(true);
    setTitlesError(null);

    getTitlesByGenre(
      { slug: selectedGenre.slug, type: filter, page: genrePage, limit: PAGE_SIZE },
      controller.signal,
    )
      .then((response) => {
        setGenreResponse(response);
        const pageResults = [
          ...(filter === 'series' ? [] : response.movies?.results ?? []),
          ...(filter === 'movie' ? [] : response.shows?.results ?? []),
        ];
        setTitles((current) => {
          if (genrePage === 1) return pageResults;
          const seen = new Set(current.map(titleKey));
          return [...current, ...pageResults.filter((item) => !seen.has(titleKey(item)))];
        });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setTitlesError(error instanceof Error ? error.message : 'Could not load titles.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setTitlesLoading(false);
      });

    return () => controller.abort();
  }, [selectedGenre?.slug, filter, genrePage, reloadKey]);

  const onContainerLayout = useCallback((e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width);
    setMeasuredWidth((prev) => (prev === w ? prev : w));
  }, []);

  const onScroll = useMemo(
    () => Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true }),
    [scrollY],
  );

  /* ---- navigation between landing and detail ---- */
  const openGenre = useCallback((genre: Genre) => {
    setSelectedSlug(genre.slug);
    setFilter('all');
    setGenrePage(1);
    setTitles([]);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, []);

  const goBack = useCallback(() => {
    setSelectedSlug(null);
    setFilter('all');
    setGenrePage(1);
    setTitles([]);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, []);

  const surprise = useCallback(() => {
    const pool = genres.filter((g) => g.slug !== selectedSlug);
    if (!pool.length) return;
    openGenre(pool[Math.floor(Math.random() * pool.length)]);
  }, [genres, openGenre, selectedSlug]);

  const retryTitles = useCallback(() => setReloadKey((k) => k + 1), []);

  // Android hardware / gesture back closes the genre first instead of leaving the tab.
  useEffect(() => {
    if (!selectedGenre) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      goBack();
      return true;
    });
    return () => sub.remove();
  }, [selectedGenre, goBack]);

  const openSearch = useCallback(() => router.push('/(tabs)/search'), [router]);

  const moods = useMemo(
    () =>
      MOODS.map((mood) => ({ mood, genre: genresBySlug[mood.genreSlug] })).filter(
        (item): item is { mood: Mood; genre: Genre } => Boolean(item.genre),
      ),
    [genresBySlug],
  );

  const filterLabel = FILTERS.find((f) => f.key === filter)?.label ?? 'All';

  const glowShift = scrollY.interpolate({ inputRange: [0, 420], outputRange: [0, -150], extrapolate: 'clamp' });
  const glowFade = scrollY.interpolate({ inputRange: [0, 380], outputRange: [1, 0.35], extrapolate: 'clamp' });
  const heroShift = scrollY.interpolate({ inputRange: [-200, 0, 360], outputRange: [-50, 0, 80], extrapolate: 'clamp' });
  const headerShift = scrollY.interpolate({ inputRange: [0, 220], outputRange: [0, -14], extrapolate: 'clamp' });
  const headerFade = scrollY.interpolate({ inputRange: [0, 200], outputRange: [1, 0.6], extrapolate: 'clamp' });

  const showSkeleton = titlesLoading && titles.length === 0 && !titlesError;

  return (
    <Screen>
      <View style={{ flex: 1 }}>
        {/* Ambient light: the screen takes on the colour of whatever genre is centred. */}
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: GLOW_HEIGHT,
            opacity: glowFade,
            transform: [{ translateY: glowShift }],
          }}
        >
          {selectedGenre && selectedPal ? (
            <Gradient colors={[withAlpha(selectedPal.glow, 0.55), withAlpha(selectedPal.glow, 0)]} />
          ) : (
            featured.map((genre, i) => {
              const inputRange = [(i - 1) * featSnap, i * featSnap, (i + 1) * featSnap];
              return (
                <Animated.View
                  key={genre.slug}
                  style={[
                    StyleSheet.absoluteFill,
                    { opacity: scrollX.interpolate({ inputRange, outputRange: [0, 1, 0], extrapolate: 'clamp' }) },
                  ]}
                >
                  <Gradient colors={[withAlpha(paletteOf(genre.accent).glow, 0.55), withAlpha(paletteOf(genre.accent).glow, 0)]} />
                </Animated.View>
              );
            })
          )}
          <SparkleField count={10} seed={selectedGenre ? 5 : 3} color={theme.colors.accent} minSize={5} maxSize={13} />
        </Animated.View>

        <Animated.ScrollView
          ref={scrollRef}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          scrollEventThrottle={16}
          onScroll={onScroll}
          contentContainerStyle={{ paddingBottom: SPACING.xxxl * 1.5, alignItems: 'center' }}
        >
          <View onLayout={onContainerLayout} style={{ width: '100%', maxWidth: MAX_CONTENT_WIDTH }}>
            {/* ------------------------------ HEADER ------------------------------ */}
            <Animated.View
              style={{
                paddingHorizontal: r.gutter,
                paddingTop: SPACING.xl,
                gap: SPACING.lg,
                opacity: headerFade,
                transform: [{ translateY: headerShift }],
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: SPACING.md }}>
                <View style={{ flexShrink: 1, gap: 6 }}>
                  <View
                    style={{
                      alignSelf: 'flex-start',
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 8,
                      paddingVertical: 5,
                      paddingHorizontal: 12,
                      borderRadius: 999,
                      backgroundColor: withAlpha(theme.colors.accent, 0.12),
                      borderWidth: 1,
                      borderColor: withAlpha(theme.colors.accent, 0.32),
                    }}
                  >
                    <Sparkle size={11} color={theme.colors.accent} />
                    <AppText color={theme.colors.accent} style={eyebrow(11)}>
                      Cinelogue
                    </AppText>
                  </View>
                  <AppText
                    accessibilityRole="header"
                    numberOfLines={1}
                    maxFontSizeMultiplier={1.15}
                    style={display(fitDisplay('Discover', available - 72, 52, 32))}
                  >
                    Discover
                  </AppText>
                  <AppText color={theme.colors.textMuted} numberOfLines={2} style={{ fontSize: 15, lineHeight: 21 }}>
                    <AppText color={theme.colors.text} style={{ fontWeight: '700', fontSize: 15 }}>
                      {greeting}
                    </AppText>{' '}
                    Find the film that fits tonight.
                  </AppText>
                </View>

                <GlassButton onPress={surprise} label="Surprise me with a random genre" size={56} tint={theme.colors.accent}>
                  <SpinSparkle color={theme.colors.accent} size={24} />
                </GlassButton>
              </View>

              <Pressable
                onPress={openSearch}
                accessibilityRole="search"
                accessibilityLabel="Search movies and series"
                style={({ pressed }) => ({
                  minHeight: 60,
                  paddingLeft: 10,
                  paddingRight: 12,
                  borderRadius: 30,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 14,
                  backgroundColor: withAlpha(theme.colors.text, pressed ? 0.11 : 0.06),
                  borderWidth: 1,
                  borderColor: pressed ? theme.colors.accent : withAlpha(theme.colors.text, 0.14),
                  shadowColor: theme.colors.accent,
                  shadowOpacity: pressed ? 0.4 : 0.16,
                  shadowRadius: 18,
                  shadowOffset: { width: 0, height: 8 },
                  elevation: 4,
                  transform: [{ scale: pressed ? 0.985 : 1 }],
                })}
              >
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: withAlpha(theme.colors.accent, 0.16),
                  }}
                >
                  <SearchGlyph size={18} color={theme.colors.accent} thickness={2} />
                </View>
                <AppText color={theme.colors.textMuted} numberOfLines={1} style={{ flex: 1, fontSize: 15 }}>
                  Titles, people, moods
                </AppText>
                <View
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 17,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: withAlpha(theme.colors.text, 0.08),
                  }}
                >
                  <ArrowGlyph size={14} color={theme.colors.text} thickness={1.8} />
                </View>
              </Pressable>
            </Animated.View>

            {/* ------------------------------ BODY -------------------------------- */}
            {!selectedGenre ? (
              <Enter key="landing" style={{ paddingTop: SPACING.lg, gap: SPACING.xl + 8 }}>
                {genresLoading ? (
                  <View style={{ paddingHorizontal: r.gutter }}>
                    <AppText color={theme.colors.textMuted} style={{ fontSize: 13 }}>
                      Refreshing genres...
                    </AppText>
                  </View>
                ) : null}
                {genresError ? (
                  <View style={{ paddingHorizontal: r.gutter }}>
                    <AppText color={theme.colors.textMuted} style={{ fontSize: 13 }}>
                      Showing saved genre artwork. Live genre catalogue couldn't load: {genresError}
                    </AppText>
                  </View>
                ) : null}

                {/* Featured coverflow (full bleed) */}
                <FeaturedCarousel
                  genres={featured}
                  viewportWidth={containerWidth}
                  cardWidth={featW}
                  cardHeight={featH}
                  gap={GAP}
                  tall={r.isTablet}
                  scrollX={scrollX}
                  onPress={openGenre}
                />

                <View style={{ paddingHorizontal: r.gutter, gap: SPACING.xl + 8 }}>
                  <View style={{ gap: SPACING.md + 2 }}>
                    <SectionHeader eyebrowText="By feeling" title="Tonight, I'm feeling" />
                    <Rail gutter={r.gutter}>
                      {moods.map(({ mood, genre }) => (
                        <MoodChip key={mood.key} mood={mood} genre={genre} onPress={openGenre} />
                      ))}
                    </Rail>
                  </View>

                  <View style={{ gap: SPACING.md + 2 }}>
                    <SectionHeader eyebrowText="The full shelf" title="Every genre" trailing={String(genres.length)} />
                    {/* Explicit rows: every card is the same size and columns always line up. */}
                    <View style={{ gap: GAP }}>
                      {genreRows.map((row, ri) => (
                        <View key={ri} style={{ flexDirection: 'row', gap: GAP }}>
                          {row.map(({ genre, index }) => (
                            <GenreCard
                              key={genre.slug}
                              genre={genre}
                              index={index}
                              width={cardWidth}
                              height={Math.round(cardWidth * CARD_RATIO)}
                              onPress={openGenre}
                            />
                          ))}
                        </View>
                      ))}
                    </View>
                  </View>

                  <PressableScale
                    onPress={surprise}
                    accessibilityRole="button"
                    accessibilityLabel="Surprise me with a random genre"
                    style={{
                      borderRadius: 32,
                      overflow: 'hidden',
                      backgroundColor: withAlpha(theme.colors.accent, 0.1),
                      borderWidth: 1,
                      borderColor: withAlpha(theme.colors.accent, 0.55),
                      shadowColor: theme.colors.accent,
                      shadowOpacity: 0.4,
                      shadowRadius: 22,
                      shadowOffset: { width: 0, height: 10 },
                      elevation: 8,
                    }}
                    contentStyle={{
                      minHeight: 68,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 12,
                      paddingHorizontal: 24,
                    }}
                  >
                    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                      <Gradient colors={[withAlpha(theme.colors.accent, 0.32), withAlpha(theme.colors.accent, 0.04)]} />
                    </View>
                    <SpinSparkle color={theme.colors.accent} />
                    <AppText color={theme.colors.text} style={{ fontWeight: '800', fontSize: 16 }}>
                      Can't decide? Surprise me
                    </AppText>
                  </PressableScale>
                </View>
              </Enter>
            ) : (
              <Enter
                key={selectedGenre.slug}
                style={{ paddingHorizontal: r.gutter, paddingTop: SPACING.lg, gap: SPACING.xl }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.md }}>
                  <GlassButton onPress={goBack} label="Back to all genres" size={46}>
                    <ArrowGlyph size={18} rotate={180} color={theme.colors.text} thickness={2} />
                  </GlassButton>
                  <View style={{ gap: 2 }}>
                    <AppText color={theme.colors.textMuted} style={eyebrow(10.5)}>
                      All genres
                    </AppText>
                    <AppText color={theme.colors.text} style={{ fontWeight: '700', fontSize: 14 }}>
                      {selectedGenre.name}
                    </AppText>
                  </View>
                </View>

                <GenreHero genre={selectedGenre} width={available} height={heroH} tall={r.isTablet} shiftY={heroShift} />

                <View style={{ gap: SPACING.md + 2 }}>
                  <SectionHeader
                    eyebrowText="Now showing"
                    title={`Explore ${selectedGenre.name}`}
                    trailing={titles.length > 0 ? String(titles.length) : undefined}
                  />
                  <SegmentedControl
                    options={FILTERS}
                    value={filter}
                    onChange={(next) => { setFilter(next); setGenrePage(1); setTitles([]); }}
                    accessibilityLabel="Show movies, series or both"
                  />
                </View>

                <View style={{ gap: SPACING.md }}>
                  {titlesError ? (
                    <StateCard
                      title="Couldn't load titles"
                      body={titlesError}
                      actionLabel="Try again"
                      onAction={retryTitles}
                    />
                  ) : null}

                  {showSkeleton ? (
                    <View style={{ gap: GAP }}>
                      {skeletonRows.map((row, ri) => (
                        <View key={ri} style={{ flexDirection: 'row', gap: GAP }}>
                          {row.map((i) => (
                            <Skeleton key={i} width={posterWidth} height={Math.round(posterWidth * POSTER_RATIO)} />
                          ))}
                        </View>
                      ))}
                    </View>
                  ) : null}

                  {!titlesLoading && !titlesError && titles.length === 0 ? (
                    <StateCard
                      title={`No ${filterLabel.toLowerCase()} here yet`}
                      body="Try another filter, or pick a different genre below."
                    />
                  ) : null}

                  {titles.length > 0 ? (
                    <View style={{ gap: GAP }}>
                      {posterRows.map((row, ri) => (
                        <View key={ri} style={{ flexDirection: 'row', gap: GAP }}>
                          {row.map((item, ci) => {
                            const i = ri * posterColumns + ci;
                            const route = detailsRouteParams(item, item.type === 'show' ? 'series' : undefined);
                            return (
                              <Enter key={titleKey(item)} delay={Math.min((i % PAGE_SIZE) * 28, 360)} distance={14}>
                                <MoviePoster
                                  uri={item.poster}
                                  title={item.title}
                                  year={item.year}
                                  width={posterWidth}
                                  onPress={() => {
                                    if (!route) return;
                                    router.push({
                                      pathname: '/title/[id]',
                                      params: { id: route.id, ...(route.type ? { type: route.type } : {}) },
                                    });
                                  }}
                                />
                              </Enter>
                            );
                          })}
                        </View>
                      ))}
                    </View>
                  ) : null}

                  {(() => {
                    const moviePages = filter === 'series' ? 0 : genreResponse?.movies?.pagination.pages ?? 0;
                    const showPages = filter === 'movie' ? 0 : genreResponse?.shows?.pagination.pages ?? 0;
                    const maxPages = Math.max(moviePages, showPages);
                    return genrePage < maxPages && titles.length > 0 ? (
                      <PressableScale
                        onPress={() => setGenrePage((page) => page + 1)}
                        accessibilityRole="button"
                        accessibilityLabel="Load more titles"
                        style={{
                          alignSelf: 'center',
                          marginTop: SPACING.sm,
                          borderRadius: 26,
                          borderWidth: 1,
                          borderColor: withAlpha(theme.colors.accent, 0.5),
                          backgroundColor: withAlpha(theme.colors.accent, 0.12),
                        }}
                        contentStyle={{
                          minHeight: 52,
                          paddingHorizontal: 28,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <AppText color={theme.colors.text} style={{ fontWeight: '700' }}>
                          {titlesLoading ? 'Loading...' : 'Load more'}
                        </AppText>
                      </PressableScale>
                    ) : null;
                  })()}
                </View>

                <View style={{ gap: SPACING.md + 2 }}>
                  <SectionHeader eyebrowText="Keep going" title="More genres" />
                  <Rail gutter={r.gutter}>
                    {genres.filter((g) => g.slug !== selectedGenre.slug).map((genre) => (
                      <GenrePill key={genre.slug} genre={genre} onPress={openGenre} />
                    ))}
                  </Rail>
                </View>
              </Enter>
            )}
          </View>
        </Animated.ScrollView>
      </View>
    </Screen>
  );
}