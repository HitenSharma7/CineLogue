
import React, { useCallback, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ART_OF_CRIME_LABEL,
  ART_OF_CRIME_SUBTITLE,
  ART_OF_CRIME_MOVIES,
  ART_OF_CRIME_SERIES,
} from '@/data/artOfCrime';
import { HindiHitsShelf } from '@/components/home/HindiHitsShelf';
import { VaultHomeBanner } from '@/components/home/VaultHomeBanner';
import {
  SPY_FILES,
  SPY_FILES_LABEL,
  SPY_FILES_SUBTITLE,
} from '@/data/spyFiles';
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

const AVATAR_SIZE = 44;


const HEADER_ROW_HEIGHT = Math.max(
  AVATAR_SIZE,
  MIN_TOUCH_TARGET,
);

function greeting(): string {
  const h = new Date().getHours();

  return h < 5
    ? 'Late night'
    : h < 12
      ? 'Good morning'
      : h < 17
        ? 'Good afternoon'
        : 'Good evening';
}

/** Placeholder avatar until authentication/profile data is connected. */
function AvatarPlaceholder({
  size = AVATAR_SIZE,
}: {
  size?: number;
}) {
  const { theme } = useTheme();

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: theme.colors.surfaceElevated,
        borderWidth: 2,
        borderColor: theme.colors.accent,
        overflow: 'hidden',
        alignItems: 'center',
      }}
    >
      <View
        style={{
          marginTop: size * 0.18,
          width: size * 0.34,
          height: size * 0.34,
          borderRadius: size * 0.17,
          backgroundColor: theme.colors.textMuted,
        }}
      />

      <View
        style={{
          marginTop: size * 0.06,
          width: size * 0.72,
          height: size * 0.5,
          borderRadius: size * 0.36,
          backgroundColor: theme.colors.textMuted,
        }}
      />
    </View>
  );
}

export function HomeScreen() {
  const router = useRouter();
  const spyFiles = useEditorsPicks(SPY_FILES);

const artOfCrimeMovies = useEditorsPicks(ART_OF_CRIME_MOVIES);
const artOfCrimeSeries = useEditorsPicks(ART_OF_CRIME_SERIES);
  const { theme } = useTheme();
  const [menuVisible, setMenuVisible] = useState(false);
  const r = useResponsive();
  const insets = useSafeAreaInsets();
  const reduce = useReducedMotionPref();

  const openTitle = useOpenTitle();

  // Hidden Gems
  const hiddenGemsMovies = useHiddenGems('movie');
  const hiddenGemsSeries = useHiddenGems('series');

  // Existing curated section.
  const picks = useEditorsPicks(EDITORS_PICKS);

  // Live discovery data from our own backend (Trakt provider).
  const trendingMovies = useHomeDiscovery(
    'trending',
    'movie',
    20,
  );

  const trendingShows = useHomeDiscovery(
    'trending',
    'series',
    20,
  );

  const popularMovies = useHomeDiscovery(
    'popular',
    'movie',
    20,
  );

  const popularShows = useHomeDiscovery(
    'popular',
    'series',
    20,
  );

  const anticipatedMovies = useHomeDiscovery(
    'anticipated',
    'movie',
    20,
  );

  // Hindi Hits from our backend.
  const hindiMovies = useHindiHits();

  const goSearch = useCallback(
    () => router.push('/(tabs)/search'),
    [router],
  );

  const goProfile = useCallback(
    () => router.push('/(tabs)/profile'),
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

  const enter = (index: number) =>
    reduce
      ? undefined
      : FadeInDown.duration(380).delay(index * 90);

  // Hero candidates come from live trending data, not the curated picks.
  const trendingForHero = useMemo(
    () => [
      ...trendingMovies.items,
      ...trendingShows.items,
    ],
    [trendingMovies.items, trendingShows.items],
  );

  const hero = useHomeHero(
    trendingForHero,
    HERO_COUNT,
  );

  const trendingDiscoveryReady =
    trendingMovies.status === 'ready' &&
    trendingShows.status === 'ready';

  const trendingDiscoveryLoading =
    trendingMovies.status === 'loading' ||
    trendingShows.status === 'loading';

  const trendingDiscoveryError =
    trendingMovies.status === 'error' &&
    trendingShows.status === 'error';

  const heroHeight = r.isTablet
    ? 560
    : Math.min(
        680,
        Math.max(520, Math.round(r.height * 0.68)),
      );

  const headerTop = insets.top + SPACING.md;
  const headerOffset = headerTop + HEADER_ROW_HEIGHT;

  return (
    <Screen edges={[]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingBottom: SPACING.xxl,
          gap: SPACING.xxl,
        }}
      >
        {/* THE VAULT — premium editorial destination, above the existing hero */}
        <View style={{ width: r.contentWidth, alignSelf: 'center', paddingHorizontal: r.gutter }}>
          <VaultHomeBanner />
        </View>

        {/* HERO + FLOATING HEADER */}
        <View
          style={{
            width: r.contentWidth,
            alignSelf: 'center',
          }}
        >
          {hero.status === 'ready' && hero.items.length > 0 ? (
            <HeroCarousel
              items={hero.items}
              width={r.contentWidth}
              height={heroHeight}
              gutter={r.gutter}
              wide={r.isTablet}
              label="Trending Now"
              headerOffset={headerOffset}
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
                onRetry={hero.retry}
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
                  <AppText
                    variant="display"
                    accessibilityRole="header"
                  >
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

          {/* Floating greeting / profile / settings header */}
          <View
            pointerEvents="box-none"
            style={{
              position: 'absolute',
              top: headerTop,
              left: r.gutter,
              right: r.gutter,
              height: HEADER_ROW_HEIGHT,
              flexDirection: 'row',
              alignItems: 'center',
              gap: SPACING.md,
              zIndex: 10,
            }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open profile"
              onPress={goProfile}
              hitSlop={6}
            >
              <AvatarPlaceholder />
            </Pressable>

            <View
              style={{
                flex: 1,
                justifyContent: 'center',
              }}
            >
              <AppText
                variant="caption"
                muted
                numberOfLines={1}
              >
                {greeting()},
              </AppText>

              <AppText
                variant="heading"
                numberOfLines={1}
              >
                Cinephile
              </AppText>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open menu"
              accessibilityState={{ expanded: menuVisible }}
              onPress={() => setMenuVisible(true)}
              hitSlop={6}
              style={{
                width: MIN_TOUCH_TARGET,
                height: MIN_TOUCH_TARGET,
                borderRadius: RADII.pill,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: theme.colors.overlay,
                borderWidth: 1,
                borderColor: theme.colors.border,
              }}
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
            </Pressable>
          </View>
        </View>

        {/* TRENDING MOVIES */}
        <Animated.View entering={enter(0)}>
          <PosterShelf
            title="Trending Movies"
            subtitle="Movies everyone's watching right now."
            size="lg"
            status={trendingMovies.status}
            items={trendingMovies.items}
            errorMessage={trendingMovies.error?.message}
            onOpen={openTitle}
            onRetry={trendingMovies.retry}
          />
        </Animated.View>

        {/* TRENDING SERIES */}
        <Animated.View entering={enter(1)}>
          <PosterShelf
            title="Trending Series"
            subtitle="Popular shows making waves."
            size="lg"
            status={trendingShows.status}
            items={trendingShows.items}
            errorMessage={trendingShows.error?.message}
            onOpen={openTitle}
            onRetry={trendingShows.retry}
          />
        </Animated.View>

        {/* POPULAR MOVIES */}
        <Animated.View entering={enter(2)}>
          <PosterShelf
            title="Popular Movies"
            subtitle="The most popular movies right now."
            size="lg"
            status={popularMovies.status}
            items={popularMovies.items}
            errorMessage={popularMovies.error?.message}
            onOpen={openTitle}
            onRetry={popularMovies.retry}
          />
        </Animated.View>

        {/* POPULAR SERIES */}
        <Animated.View entering={enter(3)}>
          <PosterShelf
            title="Popular Series"
            subtitle="Popular television worth exploring."
            size="lg"
            status={popularShows.status}
            items={popularShows.items}
            errorMessage={popularShows.error?.message}
            onOpen={openTitle}
            onRetry={popularShows.retry}
          />
        </Animated.View>

        {/* ANTICIPATED MOVIES */}
        <Animated.View entering={enter(4)}>
          <PosterShelf
            title="Most Anticipated"
            subtitle="Movies people are looking forward to."
            size="lg"
            status={anticipatedMovies.status}
            items={anticipatedMovies.items}
            errorMessage={anticipatedMovies.error?.message}
            onOpen={openTitle}
            onRetry={anticipatedMovies.retry}
          />
        </Animated.View>
         
<PosterShelf
  title={SPY_FILES_LABEL}
  subtitle={SPY_FILES_SUBTITLE}
  status={spyFiles.status}
  items={spyFiles.items}
  errorMessage={spyFiles.error?.message}
  onRetry={spyFiles.retry}
  onOpen={openTitle}
/>
        {/* HINDI HITS */}
        <Animated.View entering={enter(5)}>
          <HindiHitsShelf
            items={hindiMovies.items}
            status={hindiMovies.status}
            errorMessage={hindiMovies.error?.message}
            onOpen={openTitle}
            onRetry={hindiMovies.retry}
          />
        </Animated.View>
        {/* THE ART OF CRIME — MOVIES */}
<Animated.View entering={enter(8)}>
  <PosterShelf
    title={`${ART_OF_CRIME_LABEL} · Movies`}
    subtitle={ART_OF_CRIME_SUBTITLE}
    size="lg"
    status={artOfCrimeMovies.status}
    items={artOfCrimeMovies.items}
    errorMessage={artOfCrimeMovies.error?.message}
    onRetry={artOfCrimeMovies.retry}
    onOpen={openTitle}
  />
</Animated.View>

{/* THE ART OF CRIME — SERIES */}
<Animated.View entering={enter(9)}>
  <PosterShelf
    title={`${ART_OF_CRIME_LABEL} · Series`}
    subtitle={ART_OF_CRIME_SUBTITLE}
    size="lg"
    status={artOfCrimeSeries.status}
    items={artOfCrimeSeries.items}
    errorMessage={artOfCrimeSeries.error?.message}
    onRetry={artOfCrimeSeries.retry}
    onOpen={openTitle}
  />
</Animated.View>

        {/* HIDDEN GEMS - MOVIES */}
        <Animated.View entering={enter(6)}>
          <PosterShelf
            title="Crowd Favorites · Movies"
            subtitle="Great movies you might have missed."
            size="lg"
            status={hiddenGemsMovies.status}
            items={hiddenGemsMovies.items}
            errorMessage={hiddenGemsMovies.error?.message}
            onOpen={openTitle}
            onRetry={hiddenGemsMovies.retry}
          />
        </Animated.View>

        {/* HIDDEN GEMS - SERIES */}
        <Animated.View entering={enter(7)}>
          <PosterShelf
            title="Crowd Favorites · Series"
            subtitle="Great series you might have missed."
            size="lg"
            status={hiddenGemsSeries.status}
            items={hiddenGemsSeries.items}
            errorMessage={hiddenGemsSeries.error?.message}
            onOpen={openTitle}
            onRetry={hiddenGemsSeries.retry}
          />
        </Animated.View>

        {/* EDITOR'S PICKS — EXISTING CURATED CONTENT */}
        <Animated.View entering={enter(8)}>
          <PosterShelf
            title={EDITORS_PICKS_LABEL}
            subtitle={EDITORS_PICKS_SUBTITLE}
            size="lg"
            status={picks.status}
            items={picks.items}
            errorMessage={picks.error?.message}
            onOpen={openTitle}
            onRetry={picks.retry}
          />
        </Animated.View>

        {/* SEARCH CTA */}
        <Animated.View
          entering={enter(9)}
          style={{
            paddingHorizontal: r.gutter,
          }}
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
            }}
          >
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                right: -50,
                top: -60,
                width: 200,
                height: 200,
                borderRadius: 100,
                backgroundColor: theme.colors.accent,
                opacity: theme.isDark ? 0.22 : 0.12,
              }}
            />

            <AppText
              style={{
                fontSize: 26,
                lineHeight: 32,
                fontWeight: '800',
              }}
              accessibilityRole="header"
            >
              Looking for something else?
            </AppText>

            <AppText muted>
              Search the whole catalogue of movies and series.
            </AppText>

            <AppButton
              label="Search the catalogue"
              onPress={goSearch}
            />
          </View>
        </Animated.View>
      </ScrollView>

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
          style={{
            flex: 1,
            backgroundColor: theme.colors.overlay,
          }}
        >
          <Pressable
            onPress={() => undefined}
            style={{
              position: 'absolute',
              top: insets.top + SPACING.md + HEADER_ROW_HEIGHT + SPACING.sm,
              right: r.gutter,
              width: 230,
              padding: SPACING.sm,
              borderRadius: RADII.lg,
              backgroundColor: theme.colors.surfaceElevated,
              borderWidth: 1,
              borderColor: theme.colors.border,
            }}
          >
            <Pressable
              accessibilityRole="button"
              onPress={goAbout}
              style={{
                paddingHorizontal: SPACING.md,
                paddingVertical: SPACING.md,
                borderRadius: RADII.md,
              }}
            >
              <AppText style={{ color: theme.colors.text, fontWeight: '700' }}>
                About CineLogue
              </AppText>
              <AppText muted variant="caption">
                The story behind the experience
              </AppText>
            </Pressable>

            <View
              style={{
                height: 1,
                backgroundColor: theme.colors.border,
                marginVertical: SPACING.xs,
              }}
            />

            <Pressable
              accessibilityRole="button"
              onPress={goSettings}
              style={{
                paddingHorizontal: SPACING.md,
                paddingVertical: SPACING.md,
                borderRadius: RADII.md,
              }}
            >
              <AppText style={{ color: theme.colors.text, fontWeight: '700' }}>
                Settings
              </AppText>
              <AppText muted variant="caption">
                Personalise your CineLogue experience
              </AppText>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </Screen>
  );
}
