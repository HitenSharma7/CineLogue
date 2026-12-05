import React, { useCallback, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeInDown,
  ZoomIn,
} from 'react-native-reanimated';

import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  ART_OF_CRIME_LABEL,
  ART_OF_CRIME_SUBTITLE,
  ART_OF_CRIME_MOVIES,
  ART_OF_CRIME_SERIES,
} from '@/data/artOfCrime';
import {
  SPY_FILES,
  SPY_FILES_LABEL,
  SPY_FILES_SUBTITLE,
} from '@/data/spyFiles';
import {
  MILITARY_MIGHT_LABEL,
  MILITARY_MIGHT_SUBTITLE,
  MILITARY_MIGHT_MOVIES,
} from '@/data/militaryMight';
import { HomeLanguageShelf } from '@/components/home/HomeLanguageShelf';
import { PunjabiCinemaShelf } from '@/components/home/PunjabiCinemaShelf';

import { HindiHitsShelf } from '@/components/home/HindiHitsShelf';
import { VaultHomeBanner } from '@/components/home/VaultHomeBanner';
import { AppButton } from '@/components/AppButton';
import { AppText } from '@/components/AppText';
import { HeroCarousel } from '@/components/HeroCarousel';
import { PosterShelf } from '@/components/PosterShelf';
import { Screen } from '@/components/Screen';
import { Skeleton } from '@/components/Skeleton';
import { StateView } from '@/components/StateView';

import { BRAND } from '@/config/brand';
import {
  EDITORS_PICKS,
  EDITORS_PICKS_LABEL,
  EDITORS_PICKS_SUBTITLE,
  HERO_COUNT,
} from '@/config/editorsPicks';

import { MIN_TOUCH_TARGET, RADII, SPACING } from '@/constants/layout';

import { useEditorsPicks } from '@/hooks/useEditorsPicks';
import { useHiddenGems } from '@/hooks/useHiddenGems';
import { useHomeDiscovery, useHomeHero } from '@/hooks/useHomeDiscovery';
import { useHindiHits } from '@/hooks/useHindiHits';
import { useOpenTitle } from '@/hooks/useOpenTitle';
import { useReducedMotionPref } from '@/hooks/useReducedMotionPref';
import { useResponsive } from '@/hooks/useResponsive';

import { useTheme } from '@/styles/ThemeProvider';

const AVATAR_SIZE = 46;
const HEADER_ROW_HEIGHT = Math.max(AVATAR_SIZE, MIN_TOUCH_TARGET);

function greeting(): string {
  const h = new Date().getHours();
  if (h < 5) return 'Late night';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

/** Placeholder avatar until authentication/profile data is connected. */
function AvatarPlaceholder({ size = AVATAR_SIZE }: { size?: number }) {
  const { theme } = useTheme();

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size + 6,
        height: size + 6,
        borderRadius: (size + 6) / 2,
        borderWidth: 2,
        borderColor: theme.colors.accent,
        alignItems: 'center',
        justifyContent: 'center',
        shadowColor: theme.colors.accent,
        shadowOpacity: 0.55,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 0 },
        elevation: 8,
      }}
    >
      <View
        style={{
          width: size - 4,
          height: size - 4,
          borderRadius: (size - 4) / 2,
          backgroundColor: theme.colors.surfaceElevated,
          overflow: 'hidden',
          alignItems: 'center',
        }}
      >
        <View
          style={{
            marginTop: size * 0.16,
            width: size * 0.32,
            height: size * 0.32,
            borderRadius: size * 0.16,
            backgroundColor: theme.colors.textMuted,
          }}
        />
        <View
          style={{
            marginTop: size * 0.06,
            width: size * 0.7,
            height: size * 0.5,
            borderRadius: size * 0.35,
            backgroundColor: theme.colors.textMuted,
          }}
        />
      </View>
    </View>
  );
}

/** Small frosted circular button used in the header. */
function GlassButton({
  label,
  onPress,
  expanded,
  children,
}: {
  label: string;
  onPress: () => void;
  expanded?: boolean;
  children: React.ReactNode;
}) {
  const { theme } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={expanded === undefined ? undefined : { expanded }}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => ({
        width: MIN_TOUCH_TARGET,
        height: MIN_TOUCH_TARGET,
        borderRadius: RADII.pill,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: theme.colors.overlay,
        borderWidth: 1,
        borderColor: theme.colors.border,
        transform: [{ scale: pressed ? 0.92 : 1 }],
        opacity: pressed ? 0.85 : 1,
      })}
    >
      {children}
    </Pressable>
  );
}

/** One row inside the dropdown menu. */
function MenuItem({
  icon,
  title,
  caption,
  onPress,
}: {
  icon: string;
  title: string;
  caption: string;
  onPress: () => void;
}) {
  const { theme } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: SPACING.md,
        paddingHorizontal: SPACING.md,
        paddingVertical: SPACING.md,
        borderRadius: RADII.md,
        backgroundColor: pressed ? theme.colors.surface : 'transparent',
      })}
    >
      <View
        style={{
          width: 38,
          height: 38,
          borderRadius: 12,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.colors.surface,
          borderWidth: 1,
          borderColor: theme.colors.border,
        }}
      >
        <AppText style={{ fontSize: 18 }}>{icon}</AppText>
      </View>

      <View style={{ flex: 1 }}>
        <AppText style={{ color: theme.colors.text, fontWeight: '700' }}>
          {title}
        </AppText>
        <AppText muted variant="caption" numberOfLines={1}>
          {caption}
        </AppText>
      </View>
    </Pressable>
  );
}

export function HomeScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const r = useResponsive();
  const insets = useSafeAreaInsets();
  const reduce = useReducedMotionPref();
  const openTitle = useOpenTitle();

  const [menuVisible, setMenuVisible] = useState(false);

  // Curated sections
  const picks = useEditorsPicks(EDITORS_PICKS);
  const spyFiles = useEditorsPicks(SPY_FILES);
  const militaryMight = useEditorsPicks(MILITARY_MIGHT_MOVIES);
  const artOfCrimeMovies = useEditorsPicks(ART_OF_CRIME_MOVIES);
  const artOfCrimeSeries = useEditorsPicks(ART_OF_CRIME_SERIES);

  // Hidden gems
  const hiddenGemsMovies = useHiddenGems('movie');
  const hiddenGemsSeries = useHiddenGems('series');

  // Live discovery data from our own backend (Trakt provider)
  const trendingMovies = useHomeDiscovery('trending', 'movie', 20);
  const trendingIndianMovies = useHomeDiscovery('trending', 'movie', 20, 'in');
  const popularIndianMovies = useHomeDiscovery('popular', 'movie', 20, 'in');
  const trendingShows = useHomeDiscovery('trending', 'series', 20);
  const popularMovies = useHomeDiscovery('popular', 'movie', 20);
  const popularShows = useHomeDiscovery('popular', 'series', 20);
  const anticipatedMovies = useHomeDiscovery('anticipated', 'movie', 20);

  // Hindi Hits from our backend
  const hindiMovies = useHindiHits();

  const goSearch = useCallback(
    () => router.push('/(tabs)/search'),
    [router],
  );
  const goProfile = useCallback(
    () => router.push('/(tabs)/profile'),
    [router],
  );
  const goNotifications = useCallback(
    () => router.push('/notifications'),
    [router],
  );
  const goVault = useCallback(
    () => router.push('/vault' as never),
    [router],
  );
  const goAbout = useCallback(() => {
    setMenuVisible(false);
    router.push('/about');
  }, [router]);
  const goSettings = useCallback(() => {
    setMenuVisible(false);
    router.push('/settings');
  }, [router]);

  // Staggered entrance, capped so shelves far down never wait long.
  const enter = (index: number) =>
    reduce
      ? undefined
      : FadeInDown.duration(420)
          .delay(Math.min(index, 5) * 80)
          .springify()
          .damping(18);

  // Hero candidates come from live trending data
  // Keep true 24-hour Indian trends first, then fill the carousel
  // with popular Indian movies when the live trend chart is too sparse.
  const trendingForHero = useMemo(() => {
    const combined = [
      ...trendingIndianMovies.items,
      ...popularIndianMovies.items,
    ];
    const seen = new Set<string>();
    return combined.filter((item) => {
      const key = item.ids.imdb
        ? `imdb:${item.ids.imdb}`
        : item.ids.tmdb !== null
          ? `tmdb:${item.ids.tmdb}`
          : `${item.title.toLowerCase()}:${item.year ?? ""}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [trendingIndianMovies.items, popularIndianMovies.items]);
  const hero = useHomeHero(trendingForHero, HERO_COUNT);

  const heroHeight = r.isTablet
    ? 560
    : Math.min(680, Math.max(520, Math.round(r.height * 0.68)));

  const shelves = [
    {
      key: 'trending-movies',
      title: 'Trending Movies',
      subtitle: "Movies everyone's watching right now.",
      state: trendingMovies,
    },
    {
      key: 'trending-series',
      title: 'Trending Series',
      subtitle: 'Popular shows making waves.',
      state: trendingShows,
    },
    {
      key: 'popular-movies',
      title: 'Popular Movies',
      subtitle: 'The most popular movies right now.',
      state: popularMovies,
    },
    {
      key: 'popular-series',
      title: 'Popular Series',
      subtitle: 'Popular television worth exploring.',
      state: popularShows,
    },
    {
      key: 'anticipated',
      title: 'Most Anticipated',
      subtitle: 'Movies people are looking forward to.',
      state: anticipatedMovies,
    },
    {
      key: 'spy-files',
      title: SPY_FILES_LABEL,
      subtitle: SPY_FILES_SUBTITLE,
      state: spyFiles,
    },
    {
      key: 'military-might',
      title: MILITARY_MIGHT_LABEL,
      subtitle: MILITARY_MIGHT_SUBTITLE,
      state: militaryMight,
    },
  ];

  const lowerShelves = [
    {
      key: 'crime-movies',
      title: `${ART_OF_CRIME_LABEL} · Movies`,
      subtitle: ART_OF_CRIME_SUBTITLE,
      state: artOfCrimeMovies,
    },
    {
      key: 'crime-series',
      title: `${ART_OF_CRIME_LABEL} · Series`,
      subtitle: ART_OF_CRIME_SUBTITLE,
      state: artOfCrimeSeries,
    },
    {
      key: 'gems-movies',
      title: 'Crowd Favorites · Movies',
      subtitle: 'Great movies you might have missed.',
      state: hiddenGemsMovies,
    },
    {
      key: 'gems-series',
      title: 'Crowd Favorites · Series',
      subtitle: 'Great series you might have missed.',
      state: hiddenGemsSeries,
    },
    {
      key: 'editors-picks',
      title: EDITORS_PICKS_LABEL,
      subtitle: EDITORS_PICKS_SUBTITLE,
      state: picks,
    },
  ];

  const renderShelf = (s: (typeof shelves)[number], index: number) => (
    <Animated.View key={s.key} entering={enter(index)}>
      <PosterShelf
        title={s.title}
        subtitle={s.subtitle}
        size="lg"
        status={s.state.status}
        items={s.state.items}
        errorMessage={s.state.error?.message}
        onOpen={openTitle}
        onRetry={s.state.retry}
      />
    </Animated.View>
  );

  const menuTop = insets.top + SPACING.md + HEADER_ROW_HEIGHT + SPACING.sm;

  return (
    <Screen edges={[]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingBottom: SPACING.xxl * 1.5,
          gap: SPACING.xl,
        }}
      >
        {/* TOP BAR — greeting / profile / search / menu */}
        <Animated.View
          entering={reduce ? undefined : FadeIn.duration(500)}
          style={{
            width: r.contentWidth,
            alignSelf: 'center',
            paddingTop: insets.top + SPACING.md,
            paddingHorizontal: r.gutter,
            height: insets.top + SPACING.md + HEADER_ROW_HEIGHT,
            flexDirection: 'row',
            alignItems: 'center',
            gap: SPACING.md,
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open profile"
            onPress={goProfile}
            hitSlop={6}
            style={({ pressed }) => ({
              transform: [{ scale: pressed ? 0.94 : 1 }],
            })}
          >
            <AvatarPlaceholder />
          </Pressable>

          <View style={{ flex: 1, justifyContent: 'center' }}>
            <AppText variant="caption" muted numberOfLines={1}>
              {greeting()}
            </AppText>
            <AppText
              variant="heading"
              numberOfLines={1}
              style={{ fontWeight: '800', letterSpacing: 0.2 }}
            >
              Cinephile
            </AppText>
          </View>

          <GlassButton label="Search" onPress={goSearch}>
            <AppText style={{ fontSize: 22, fontWeight: "600" }}>⌕</AppText>
          </GlassButton>

          <GlassButton label="Notifications" onPress={goNotifications}>
            <AppText style={{ fontSize: 20 }}>♧</AppText>
          </GlassButton>

          <GlassButton
            label="Open menu"
            expanded={menuVisible}
            onPress={() => setMenuVisible(true)}
          >
            <AppText
              style={{
                color: theme.colors.text,
                fontSize: 25,
                lineHeight: 27,
                fontWeight: '700',
              }}
            >
              ⋯
            </AppText>
          </GlassButton>
        </Animated.View>

        {/* THE VAULT — sits right above the hero */}
        <Animated.View
          entering={enter(0)}
          style={{
            width: r.contentWidth,
            alignSelf: 'center',
            paddingHorizontal: r.gutter,
          }}
        >
          <VaultHomeBanner onPress={goVault} />
        </Animated.View>

        {/* HERO */}
        <View style={{ width: r.contentWidth, alignSelf: 'center' }}>
          {hero.status === 'ready' && hero.items.length > 0 ? (
            <HeroCarousel
              items={hero.items}
              width={r.contentWidth}
              height={heroHeight}
              gutter={r.gutter}
              wide={r.isTablet}
              label="Trending Now · Indian Movies"
              headerOffset={SPACING.md}
              onOpen={openTitle}
              onSearch={goSearch}
            />
          ) : hero.status === 'error' ? (
            <View
              style={{
                width: r.contentWidth,
                minHeight: heroHeight,
                backgroundColor: theme.colors.surface,
                justifyContent: 'center',
                padding: r.gutter,
              }}
            >
              <StateView
                kind="error"
                title="Couldn't load featured titles"
                message={hero.error?.message}
                onRetry={() => { trendingIndianMovies.retry(); popularIndianMovies.retry(); }}
              />
            </View>
          ) : (
            <View
              style={{
                width: r.contentWidth,
                height: heroHeight,
                backgroundColor: theme.colors.surface,
                justifyContent: 'flex-end',
                padding: r.gutter,
                gap: SPACING.md,
              }}
            >
              {hero.status === 'loading' ? (
                <>
                  <Skeleton width="30%" height={22} radius={RADII.pill} />
                  <Skeleton width="85%" height={44} />
                  <Skeleton width="100%" height={60} />
                  <Skeleton width="100%" height={56} radius={RADII.pill} />
                </>
              ) : (
                <>
                  <AppText variant="display" accessibilityRole="header">
                    {BRAND.tagline}
                  </AppText>
                  <AppText muted>
                    Discover movies and series worth watching.
                  </AppText>
                  <AppButton
                    label="Search movies and series"
                    onPress={goSearch}
                  />
                </>
              )}
            </View>
          )}
        </View>

        {/* SHELVES */}
        {shelves.map(renderShelf)}

        {/* LANGUAGE-WISE CINEMA */}
        {[
          { code: 'ta', label: 'Tamil', subtitle: 'Standout films from Tamil cinema.' },
          { code: 'te', label: 'Telugu', subtitle: 'Big-screen storytelling from Telugu cinema.' },
          { code: 'ml', label: 'Malayalam', subtitle: 'Character-led stories and fresh voices.' },
          { code: 'bn', label: 'Bengali', subtitle: 'Distinctive stories from Bengali cinema.' },
          { code: 'kn', label: 'Kannada', subtitle: 'New-wave and essential Kannada films.' },
          { code: 'mr', label: 'Marathi', subtitle: 'A handpicked window into Marathi cinema.' },
          { code: 'ko', label: 'Korean', subtitle: 'Contemporary Korean cinema.' },
          { code: 'ja', label: 'Japanese', subtitle: 'Essential and contemporary Japanese films.' },
          { code: 'en', label: 'English', subtitle: 'Popular English-language films.' },
        ].map((language) => (
          <Animated.View key={language.code} entering={enter(shelves.length + 1)}>
            <HomeLanguageShelf language={language} />
          </Animated.View>
        ))}

        <Animated.View entering={enter(shelves.length + 4)}>
          <PunjabiCinemaShelf />
        </Animated.View>

        {/* HINDI HITS */}
        <Animated.View entering={enter(shelves.length + 12)}>
          <HindiHitsShelf
            items={hindiMovies.items}
            status={hindiMovies.status}
            errorMessage={hindiMovies.error?.message}
            onOpen={openTitle}
            onRetry={hindiMovies.retry}
          />
        </Animated.View>

        {lowerShelves.map((s, i) => renderShelf(s, shelves.length + 1 + i))}

        {/* SEARCH CTA */}
        <Animated.View
          entering={enter(0)}
          style={{ paddingHorizontal: r.gutter }}
        >
          <View
            style={{
              padding: SPACING.xl,
              borderRadius: RADII.xl,
              backgroundColor: theme.colors.surface,
              borderWidth: 1,
              borderColor: theme.colors.border,
              gap: SPACING.md,
              overflow: 'hidden',
              shadowColor: theme.colors.accent,
              shadowOpacity: theme.isDark ? 0.25 : 0.12,
              shadowRadius: 24,
              shadowOffset: { width: 0, height: 10 },
              elevation: 6,
            }}
          >
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                right: -60,
                top: -70,
                width: 220,
                height: 220,
                borderRadius: 110,
                backgroundColor: theme.colors.accent,
                opacity: theme.isDark ? 0.24 : 0.13,
              }}
            />
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: -40,
                bottom: -80,
                width: 160,
                height: 160,
                borderRadius: 80,
                backgroundColor: theme.colors.accent,
                opacity: theme.isDark ? 0.12 : 0.07,
              }}
            />

            <View
              style={{
                alignSelf: 'flex-start',
                paddingHorizontal: SPACING.md,
                paddingVertical: 4,
                borderRadius: RADII.pill,
                borderWidth: 1,
                borderColor: theme.colors.accent,
                backgroundColor: theme.colors.overlay,
              }}
            >
              <AppText
                variant="caption"
                style={{
                  color: theme.colors.accent,
                  fontWeight: '800',
                  letterSpacing: 1.2,
                }}
              >
                DISCOVER MORE
              </AppText>
            </View>

            <AppText
              style={{ fontSize: 28, lineHeight: 34, fontWeight: '800' }}
              accessibilityRole="header"
            >
              Looking for something else?
            </AppText>

            <AppText muted>
              Search the whole catalogue of movies and series.
            </AppText>

            <AppButton label="Search the catalogue" onPress={goSearch} />
          </View>
        </Animated.View>

        {/* FOOTER */}
        <View style={{ alignItems: 'center', opacity: 0.7 }}>
          <AppText variant="caption" muted>
            Made for movie lovers
          </AppText>
        </View>
      </ScrollView>

      {/* MENU */}
      <Modal
        visible={menuVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setMenuVisible(false)}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close menu"
          onPress={() => setMenuVisible(false)}
          style={{ flex: 1, backgroundColor: theme.colors.overlay }}
        >
          <Animated.View
            entering={reduce ? undefined : ZoomIn.duration(180)}
            style={{
              position: 'absolute',
              top: menuTop,
              right: r.gutter,
              width: 270,
            }}
          >
            <Pressable
              onPress={() => undefined}
              style={{
                padding: SPACING.sm,
                borderRadius: RADII.xl,
                backgroundColor: theme.colors.surfaceElevated,
                borderWidth: 1,
                borderColor: theme.colors.border,
                shadowColor: '#000',
                shadowOpacity: 0.35,
                shadowRadius: 24,
                shadowOffset: { width: 0, height: 12 },
                elevation: 16,
              }}
            >
              <MenuItem
                icon="C"
                title="About CineLogue"
                caption="The story behind the experience"
                onPress={goAbout}
              />

              <View
                style={{
                  height: 1,
                  backgroundColor: theme.colors.border,
                  marginVertical: SPACING.xs,
                  marginHorizontal: SPACING.md,
                }}
              />

              <MenuItem
                icon="S"
                title="Settings"
                caption="Personalise your experience"
                onPress={goSettings}
              />
            </Pressable>
          </Animated.View>
        </Pressable>
      </Modal>
    </Screen>
  );
}