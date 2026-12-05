import React, { useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  Animated,
  Dimensions,
  Easing,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams } from 'expo-router';

import { AppButton } from '@/components/AppButton';
import { AppText } from '@/components/AppText';
import { MoviePoster } from '@/components/MoviePoster';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Skeleton } from '@/components/Skeleton';
import { StateView } from '@/components/StateView';

import { RADII, SPACING } from '@/constants/layout';
import { useResponsive } from '@/hooks/useResponsive';
import { useTitleDetails } from '@/hooks/useTitleDetails';
import { asTitleType } from '@/services/movieService';
import { resolveImageUrl } from '@/services/imageService';
import { useTheme } from '@/styles/ThemeProvider';
import { ReviewsSection } from '@/components/ReviewsSection';
import { TrailerCard } from '@/components/TrailerCard';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const HERO_HEIGHT = SCREEN_HEIGHT * 0.55;
const GOLD = '#F5C55A';

const TYPE_LABEL: Record<string, string> = {
  movie: 'MOVIE',
  series: 'SERIES',
};

/* ------------------------------ helpers ------------------------------ */

function formatRuntime(minutes: number | null): string | null {
  if (minutes == null || minutes <= 0) return null;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return hours > 0 ? `${hours}h ${rest}m` : `${rest}m`;
}

function formatReleaseDate(date: string | null): string | null {
  if (!date) return null;
  const parsed = new Date(`${date.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return date;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/** Adds alpha to a #RRGGBB colour; falls back to the original colour otherwise. */
function withAlpha(color: string, alpha: number): string {
  if (/^#[0-9a-fA-F]{6}$/.test(color)) {
    const a = Math.round(Math.min(Math.max(alpha, 0), 1) * 255)
      .toString(16)
      .padStart(2, '0');
    return `${color}${a}`;
  }
  return color;
}

function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

/* --------------------------- entrance fade-in --------------------------- */

function FadeIn({
  delay = 0,
  children,
  style,
}: {
  delay?: number;
  children: React.ReactNode;
  style?: any;
}) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: 1,
      duration: 650,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [delay, progress]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: progress,
          transform: [
            {
              translateY: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [28, 0],
              }),
            },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

/* ------------------------------- screen ------------------------------- */

export function TitleDetailsScreen() {
  const params = useLocalSearchParams<{ id?: string; type?: string }>();

  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const rawType = Array.isArray(params.type) ? params.type[0] : params.type;
  const type = asTitleType(rawType);

  const { data, loading, error, retry } = useTitleDetails(id, type);

  const r = useResponsive();
  const { theme } = useTheme();
  const accent = theme.colors.accent;

  const scrollY = useRef(new Animated.Value(0)).current;

  const posterW = r.isTablet ? 280 : Math.min(Math.round(r.inner * 0.45), 180);
  const posterH = r.posterHeight(posterW);

  const runtimeLabel = data ? formatRuntime(data.runtime) : null;
  const releaseDateLabel = data ? formatReleaseDate(data.releaseDate) : null;

  const heroImageUri = resolveImageUrl(data?.backdrop ?? data?.poster);
  const titleType = data?.type ?? type ?? 'movie';
  const isSeries = titleType === 'series';

  const heroTranslateY = scrollY.interpolate({
    inputRange: [-HERO_HEIGHT, 0, HERO_HEIGHT],
    outputRange: [-HERO_HEIGHT * 0.5, 0, HERO_HEIGHT * 0.3],
    extrapolate: 'clamp',
  });

  const heroScale = scrollY.interpolate({
    inputRange: [-HERO_HEIGHT, 0],
    outputRange: [2, 1],
    extrapolateRight: 'clamp',
  });

  // Hero badges fade away as the user scrolls down.
  const heroBadgeOpacity = scrollY.interpolate({
    inputRange: [0, HERO_HEIGHT * 0.35],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  const castList = data?.credits?.actors.length
    ? data.credits.actors
    : (data?.cast ?? []).map((name) => ({
        name,
        role: null,
        profile: null,
        tmdb_id: null,
      }));

  const directors = data?.credits?.directors ?? [];
  const writers = data?.credits?.writers ?? [];

  return (
    <Screen>
      <ScreenHeader title="CineLogue" />

      {loading ? (
        <View style={styles.loading}>
          <Skeleton width="100%" height={HERO_HEIGHT} />
          <View style={styles.loadingOverlap}>
            <Skeleton width={posterW} height={posterH} />
            <View style={{ flex: 1, gap: 10, paddingTop: 50 }}>
              <Skeleton width="90%" height={32} />
              <Skeleton width="60%" height={20} />
              <Skeleton width="80%" height={20} />
            </View>
          </View>
        </View>
      ) : error || !data ? (
        <StateView
          kind="error"
          title="Couldn't load this title"
          message={error?.message}
          onRetry={retry}
        />
      ) : (
        <Animated.ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: SPACING.xxl }}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { y: scrollY } } }],
            { useNativeDriver: true },
          )}
          scrollEventThrottle={16}
        >
          {/* ============================ HERO ============================ */}
          <View style={[styles.hero, { height: HERO_HEIGHT }]}>
            <Animated.View
              style={[
                StyleSheet.absoluteFill,
                {
                  transform: [
                    { translateY: heroTranslateY },
                    { scale: heroScale },
                  ],
                },
              ]}
            >
              {heroImageUri ? (
                <Image
                  source={{ uri: heroImageUri ?? undefined }}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                  contentPosition="top center"
                  blurRadius={data.backdrop ? 0 : 16}
                  transition={600}
                />
              ) : (
                <LinearGradient
                  colors={[
                    withAlpha(accent, 0.35),
                    theme.colors.surfaceElevated,
                  ]}
                  style={StyleSheet.absoluteFill}
                />
              )}
            </Animated.View>

            {/* Soft top vignette so badges stay readable */}
            <LinearGradient
              colors={['rgba(0,0,0,0.55)', 'transparent']}
              locations={[0, 0.35]}
              style={StyleSheet.absoluteFill}
              pointerEvents="none"
            />

            {/* Bottom fade into the page */}
            <LinearGradient
              colors={[
                'transparent',
                'rgba(0,0,0,0.25)',
                withAlpha(theme.colors.background, 0.85),
                theme.colors.background,
              ]}
              locations={[0, 0.45, 0.8, 1]}
              style={StyleSheet.absoluteFill}
              pointerEvents="none"
            />

            {/* Floating badges */}
            <Animated.View
              style={[styles.heroBadges, { opacity: heroBadgeOpacity }]}
              pointerEvents="none"
            >
              <View
                style={[
                  styles.glassPill,
                  { borderColor: withAlpha(accent, 0.9) },
                ]}
              >
                <View style={[styles.dot, { backgroundColor: accent }]} />
                <AppText
                  variant="caption"
                  color={accent}
                  style={styles.badgeText}
                >
                  {TYPE_LABEL[titleType] ?? 'TITLE'}
                </AppText>
              </View>

              {data.rating != null && (
                <View
                  style={[
                    styles.glassPill,
                    { borderColor: withAlpha(GOLD, 0.7) },
                  ]}
                >
                  <AppText style={styles.badgeStar}>★</AppText>
                  <AppText variant="caption" style={styles.ratingBadgeText}>
                    {data.rating.toFixed(1)}
                  </AppText>
                </View>
              )}
            </Animated.View>
          </View>

          {/* ============================ BODY ============================ */}
          <View
            style={[
              styles.content,
              {
                paddingHorizontal: r.gutter,
                backgroundColor: theme.colors.background,
              },
            ]}
          >
            {/* Poster + headline info */}
            <FadeIn delay={80}>
              <View
                style={[styles.movieLayout, r.isTablet && styles.tabletLayout]}
              >
                <View
                  style={[
                    styles.posterWrap,
                    { shadowColor: accent, borderColor: withAlpha(accent, 0.35) },
                  ]}
                >
                  <MoviePoster
                    uri={data.poster}
                    title={data.title}
                    width={posterW}
                    showCaption={false}
                  />
                </View>

                <View style={styles.details}>
                  <AppText
                    variant="display"
                    accessibilityRole="header"
                    style={styles.title}
                  >
                    {data.title}
                  </AppText>

                  {/* Info pills */}
                  <View style={styles.pillRow}>
                    {data.year != null && (
                      <View
                        style={[
                          styles.infoPill,
                          { backgroundColor: theme.colors.surfaceElevated },
                        ]}
                      >
                        <AppText variant="caption" style={styles.infoPillText}>
                          {data.year}
                        </AppText>
                      </View>
                    )}

                    {runtimeLabel && (
                      <View
                        style={[
                          styles.infoPill,
                          { backgroundColor: theme.colors.surfaceElevated },
                        ]}
                      >
                        <AppText variant="caption" style={styles.infoPillText}>
                          {runtimeLabel}
                        </AppText>
                      </View>
                    )}

                    {data.type && (
                      <View
                        style={[
                          styles.infoPill,
                          { backgroundColor: withAlpha(accent, 0.16) },
                        ]}
                      >
                        <AppText
                          variant="caption"
                          color={accent}
                          style={styles.infoPillText}
                        >
                          {TYPE_LABEL[data.type] ?? data.type}
                        </AppText>
                      </View>
                    )}
                  </View>

                  {releaseDateLabel && (
                    <AppText muted variant="caption" style={styles.releaseText}>
                      Released {releaseDateLabel}
                    </AppText>
                  )}

                  {/* Rating */}
                  {data.rating != null && (
                    <View style={styles.ratingRow}>
                      <AppText style={styles.star}>★</AppText>
                      <AppText variant="heading" style={styles.ratingValue}>
                        {data.rating.toFixed(1)}
                      </AppText>
                      <AppText muted variant="caption" style={styles.ratingMax}>
                        / 10
                      </AppText>
                    </View>
                  )}
                </View>
              </View>
            </FadeIn>

            {/* Genres */}
            {data.genres.length > 0 && (
              <FadeIn delay={180}>
                <View style={styles.genreRow}>
                  {data.genres.map((genre) => (
                    <View
                      key={genre}
                      style={[
                        styles.genreChip,
                        {
                          backgroundColor: withAlpha(accent, 0.1),
                          borderColor: withAlpha(accent, 0.4),
                        },
                      ]}
                    >
                      <AppText variant="caption" style={styles.genreText}>
                        {genre}
                      </AppText>
                    </View>
                  ))}
                </View>
              </FadeIn>
            )}

            {/* Synopsis */}
            <FadeIn delay={260}>
              <View
                style={[
                  styles.synopsisCard,
                  {
                    backgroundColor: theme.colors.surfaceElevated,
                    borderColor: theme.colors.border,
                  },
                ]}
              >
                <LinearGradient
                  colors={[accent, withAlpha(accent, 0)]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 0, y: 1 }}
                  style={styles.synopsisBar}
                />

                <View style={{ flex: 1, gap: SPACING.sm }}>
                  <AppText
                    variant="caption"
                    style={[styles.sectionEyebrow, { color: accent }]}
                  >
                    THE STORY
                  </AppText>

                  <AppText muted={!data.plot} style={styles.synopsis}>
                    {data.plot ?? 'The story is waiting to be discovered.'}
                  </AppText>
                </View>
              </View>
            </FadeIn>

            {/* Trailer: optional and isolated; the rest of the details page is unchanged. */}
            {data.trailer && (
              <FadeIn delay={310}>
                <TrailerCard trailerUrl={data.trailer} />
              </FadeIn>
            )}

            {/* Cast */}
            {castList.length > 0 && (
              <FadeIn delay={340}>
                <View style={styles.section}>
                  <View style={styles.sectionHeading}>
                    <AppText
                      variant="caption"
                      style={[styles.sectionEyebrow, { color: accent }]}
                    >
                      THE PEOPLE BEHIND THE STORY
                    </AppText>
                    <AppText variant="heading" style={styles.sectionTitle}>
                      Cast & Characters
                    </AppText>
                  </View>

                  {/* Bleed to screen edges so cards slide under the gutter */}
                  <Animated.ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={{ marginHorizontal: -r.gutter }}
                    contentContainerStyle={[
                      styles.castCarousel,
                      { paddingHorizontal: r.gutter },
                    ]}
                    snapToInterval={136}
                    decelerationRate="fast"
                  >
                    {castList.map((person, index) => (
                      <View
                        key={`${person.tmdb_id ?? person.name}-${index}`}
                        style={styles.personCard}
                      >
                        <View
                          style={[
                            styles.personPortrait,
                            {
                              backgroundColor: theme.colors.surfaceElevated,
                              borderColor: theme.colors.border,
                            },
                          ]}
                        >
                          {person.profile ? (
                            <Image
                              source={{ uri: person.profile }}
                              style={StyleSheet.absoluteFill}
                              contentFit="cover"
                              transition={300}
                            />
                          ) : (
                            <LinearGradient
                              colors={[
                                withAlpha(accent, 0.28),
                                theme.colors.surfaceElevated,
                              ]}
                              style={[
                                StyleSheet.absoluteFill,
                                styles.initialsWrap,
                              ]}
                            >
                              <AppText style={styles.initialsText}>
                                {initials(person.name)}
                              </AppText>
                            </LinearGradient>
                          )}

                          <LinearGradient
                            colors={['transparent', 'rgba(0,0,0,0.85)']}
                            style={styles.portraitShade}
                          />
                        </View>

                        <View style={styles.personInfo}>
                          <AppText style={styles.personName} numberOfLines={1}>
                            {person.name}
                          </AppText>
                          {person.role && (
                            <AppText
                              muted
                              variant="caption"
                              style={styles.personRole}
                              numberOfLines={1}
                            >
                              {person.role}
                            </AppText>
                          )}
                        </View>
                      </View>
                    ))}
                  </Animated.ScrollView>
                </View>
              </FadeIn>
            )}

            {/* Directors & writers */}
            {(directors.length > 0 || writers.length > 0) && (
              <FadeIn delay={420}>
                <View style={styles.section}>
                  <View style={styles.sectionHeading}>
                    <AppText
                      variant="caption"
                      style={[styles.sectionEyebrow, { color: accent }]}
                    >
                      THE CREATIVE MINDS
                    </AppText>
                    <AppText variant="heading" style={styles.sectionTitle}>
                      Behind the {isSeries ? 'Series' : 'Film'}
                    </AppText>
                  </View>

                  {directors.length > 0 && (
                    <View
                      style={[
                        styles.creditGroup,
                        {
                          backgroundColor: theme.colors.surfaceElevated,
                          borderColor: theme.colors.border,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.creditIcon,
                          { backgroundColor: withAlpha(accent, 0.16) },
                        ]}
                      >
                        <AppText style={{ fontSize: 18 }}>🎬</AppText>
                      </View>
                      <View style={{ flex: 1, gap: 2 }}>
                        <AppText muted variant="caption" style={styles.creditLabel}>
                          DIRECTED BY
                        </AppText>
                        <AppText style={styles.creditNames}>
                          {directors.map((p) => p.name).join(', ')}
                        </AppText>
                      </View>
                    </View>
                  )}

                  {writers.length > 0 && (
                    <View
                      style={[
                        styles.creditGroup,
                        {
                          backgroundColor: theme.colors.surfaceElevated,
                          borderColor: theme.colors.border,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.creditIcon,
                          { backgroundColor: withAlpha(accent, 0.16) },
                        ]}
                      >
                        <AppText style={{ fontSize: 18 }}>✍️</AppText>
                      </View>
                      <View style={{ flex: 1, gap: 2 }}>
                        <AppText muted variant="caption" style={styles.creditLabel}>
                          WRITTEN BY
                        </AppText>
                        <AppText style={styles.creditNames}>
                          {writers.map((p) => p.name).join(', ')}
                        </AppText>
                      </View>
                    </View>
                  )}
                </View>
              </FadeIn>
            )}
            {/* Reviews */}
<FadeIn delay={460}>
  <ReviewsSection title={data} />
</FadeIn>

            {/* Actions (placeholders until watchlist / rating integration) */}
            <FadeIn delay={500}>
              <View style={styles.actions}>
                <AppButton
                  label="＋ Add to Watchlist"
                  variant="primary"
                  style={{ height: 56, borderRadius: RADII.lg }}
                  disabled
                />
                <AppButton
                  label="★  Rate this title"
                  variant="ghost"
                  style={{ height: 52, borderRadius: RADII.lg }}
                  disabled
                />
              </View>
            </FadeIn>

            {/* Footer */}
            <View
              style={[styles.footer, { borderTopColor: theme.colors.border }]}
            >
              <View style={styles.footerRule}>
                <View
                  style={[styles.footerLine, { backgroundColor: theme.colors.border }]}
                />
                <View style={[styles.footerDot, { backgroundColor: accent }]} />
                <View
                  style={[styles.footerLine, { backgroundColor: theme.colors.border }]}
                />
              </View>
              <AppText variant="caption" muted style={{ letterSpacing: 2 }}>
                CINELOGUE · FILM & SERIES DISCOVERY
              </AppText>
            </View>
          </View>
        </Animated.ScrollView>
      )}
    </Screen>
  );
}

/* ------------------------------- styles ------------------------------- */

const styles = StyleSheet.create({
  loading: { flex: 1 },

  loadingOverlap: {
    flexDirection: 'row',
    padding: SPACING.xl,
    marginTop: -80,
    gap: SPACING.lg,
  },

  /* hero */
  hero: {
    width: '100%',
    overflow: 'hidden',
  },

  heroBadges: {
    position: 'absolute',
    top: SPACING.lg,
    left: SPACING.xl,
    right: SPACING.xl,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  glassPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: RADII.pill,
    paddingHorizontal: SPACING.md,
    paddingVertical: 7,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },

  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },

  badgeText: {
    fontWeight: '900',
    letterSpacing: 2.5,
    fontSize: 10,
  },

  badgeStar: {
    color: GOLD,
    fontSize: 13,
  },

  ratingBadgeText: {
    fontWeight: '800',
    fontSize: 12,
    color: '#FFFFFF',
  },

  /* body */
  content: {
    gap: SPACING.xl,
    marginTop: -40,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingTop: SPACING.xl,
  },

  movieLayout: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.xl,
    marginTop: -70,
  },

  tabletLayout: {
    gap: SPACING.xxl,
  },

  posterWrap: {
    borderRadius: RADII.md,
    borderWidth: 1,
    elevation: 16,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.45,
    shadowRadius: 18,
  },

  details: {
    flex: 1,
    gap: SPACING.sm,
    paddingTop: 52,
  },

  title: {
    fontWeight: '900',
    letterSpacing: -0.6,
    fontSize: 28,
    lineHeight: 33,
  },

  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginTop: SPACING.xs,
  },

  infoPill: {
    borderRadius: RADII.pill,
    paddingHorizontal: SPACING.md,
    paddingVertical: 5,
  },

  infoPillText: {
    fontWeight: '700',
    fontSize: 12,
    letterSpacing: 0.3,
  },

  releaseText: {
    letterSpacing: 0.3,
  },

  ratingRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: SPACING.xs,
    marginTop: SPACING.xs,
  },

  star: {
    fontSize: 26,
    color: GOLD,
    textShadowColor: 'rgba(245, 197, 90, 0.55)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },

  ratingValue: {
    fontSize: 26,
    fontWeight: '900',
  },

  ratingMax: {
    marginLeft: 2,
  },

  /* genres */
  genreRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },

  genreChip: {
    borderRadius: RADII.pill,
    borderWidth: 1,
    paddingHorizontal: SPACING.md,
    paddingVertical: 7,
  },

  genreText: {
    fontWeight: '600',
    opacity: 0.95,
  },

  /* synopsis */
  synopsisCard: {
    flexDirection: 'row',
    gap: SPACING.lg,
    padding: SPACING.lg,
    borderRadius: RADII.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },

  synopsisBar: {
    width: 4,
    borderRadius: 2,
  },

  synopsis: {
    lineHeight: 25,
    fontSize: 15,
    opacity: 0.92,
  },

  /* sections */
  section: {
    gap: SPACING.sm,
  },

  sectionHeading: {
    marginBottom: SPACING.xs,
  },

  sectionEyebrow: {
    letterSpacing: 2.5,
    fontSize: 10,
    fontWeight: '800',
    marginBottom: 4,
  },

  sectionTitle: {
    fontWeight: '900',
    letterSpacing: -0.5,
    fontSize: 24,
  },

  /* cast */
  castCarousel: {
    gap: SPACING.md,
    paddingVertical: SPACING.sm,
  },

  personCard: {
    width: 124,
    gap: 10,
  },

  personPortrait: {
    width: 124,
    height: 168,
    borderRadius: RADII.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },

  initialsWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  initialsText: {
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: 1,
    opacity: 0.75,
  },

  portraitShade: {
    height: '40%',
    width: '100%',
    position: 'absolute',
    bottom: 0,
  },

  personInfo: {
    paddingHorizontal: 2,
    gap: 1,
  },

  personName: {
    fontWeight: '800',
    fontSize: 14,
  },

  personRole: {
    fontSize: 12,
  },

  /* credits */
  creditGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADII.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },

  creditIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },

  creditLabel: {
    letterSpacing: 1.8,
    fontSize: 10,
    fontWeight: '700',
  },

  creditNames: {
    fontWeight: '700',
    lineHeight: 22,
    fontSize: 15,
  },

  /* actions */
  actions: {
    marginTop: SPACING.md,
    gap: SPACING.md,
  },

  /* footer */
  footer: {
    marginTop: SPACING.lg,
    paddingTop: SPACING.xl,
    alignItems: 'center',
    gap: SPACING.md,
  },

  footerRule: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    width: '60%',
  },

  footerLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },

  footerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});