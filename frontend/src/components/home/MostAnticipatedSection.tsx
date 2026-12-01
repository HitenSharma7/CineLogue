
import React, { useState, useCallback } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { MoviePoster } from '@/components/MoviePoster';
import { Skeleton } from '@/components/Skeleton';
import { StateView } from '@/components/StateView';
import { SPACING, RADII } from '@/constants/layout';
import { useResponsive } from '@/hooks/useResponsive';
import { useTheme } from '@/styles/ThemeProvider';
import type { TitleSummary } from '@/type/movie';

type ContentType = 'movie' | 'series';

type Props = {
  movies: TitleSummary[];
  shows: TitleSummary[];
  moviesLoading: boolean;
  showsLoading: boolean;
  moviesError: string | null;
  showsError: string | null;
  onRetry: () => void;
  onOpen: (title: TitleSummary) => void;
};

const keyOf = (item: TitleSummary) =>
  item.ids.imdb ??
  (item.ids.tmdb !== null
    ? `tmdb:${item.ids.tmdb}`
    : `${item.type}:${item.title}:${item.year ?? ''}`);

export function MostAnticipatedSection({
  movies,
  shows,
  moviesLoading,
  showsLoading,
  moviesError,
  showsError,
  onRetry,
  onOpen,
}: Props) {
  const { theme } = useTheme();
  const r = useResponsive();
  const [contentType, setContentType] = useState<ContentType>('movie');

  const isMovie = contentType === 'movie';
  const items = isMovie ? movies : shows;
  const loading = isMovie ? moviesLoading : showsLoading;
  const error = isMovie ? moviesError : showsError;

  const posterWidth = r.isTablet
    ? 190
    : r.sizeClass === 'compact'
      ? 136
      : 152;

  const gap = SPACING.md;
  const skeletonCount = Math.max(
    3,
    Math.ceil(r.inner / (posterWidth + gap)) + 1,
  );

  const renderItem = useCallback(
    ({ item }: { item: TitleSummary }) => (
      <MoviePoster
        uri={item.poster}
        title={item.title}
        year={item.year}
        width={posterWidth}
        onPress={() => onOpen(item)}
      />
    ),
    [posterWidth, onOpen],
  );

  return (
    <View style={{ gap: SPACING.md }}>
      {/* Section heading */}
      <View style={{ paddingHorizontal: r.gutter, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.sm }}>
          <View
            style={{
              width: 4,
              height: 22,
              borderRadius: 2,
              backgroundColor: theme.colors.accent,
            }}
          />

          <AppText
            accessibilityRole="header"
            style={{
              fontSize: 22,
              lineHeight: 28,
              fontWeight: '800',
              flex: 1,
            }}
          >
            Most Anticipated
          </AppText>
        </View>

        <AppText variant="caption" muted style={{ marginLeft: SPACING.md }}>
          The movies and shows everyone is waiting for
        </AppText>
      </View>

      {/* Movies / Shows selector */}
      <View style={{ paddingHorizontal: r.gutter }}>
        <View
          style={{
            flexDirection: 'row',
            alignSelf: 'flex-start',
            backgroundColor: theme.colors.surface,
            borderWidth: 1,
            borderColor: theme.colors.border,
            borderRadius: RADII.pill,
            padding: 4,
            gap: 4,
          }}
        >
          {([
            { label: 'Movies', value: 'movie' },
            { label: 'Shows', value: 'series' },
          ] as const).map((option) => {
            const selected = contentType === option.value;

            return (
              <Pressable
                key={option.value}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => setContentType(option.value)}
                style={{
                  minHeight: 40,
                  paddingHorizontal: SPACING.xl,
                  borderRadius: RADII.pill,
                  justifyContent: 'center',
                  alignItems: 'center',
                  backgroundColor: selected
                    ? theme.colors.accent
                    : 'transparent',
                }}
              >
                <AppText
                  variant="caption"
                  style={{
                    fontWeight: selected ? '700' : '500',
                    color: selected
                      ? theme.colors.accentText
                      : theme.colors.textMuted,
                  }}
                >
                  {option.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Loading */}
      {loading ? (
        <View
          style={{
            flexDirection: 'row',
            gap,
            paddingHorizontal: r.gutter,
            overflow: 'hidden',
          }}
        >
          {Array.from({ length: skeletonCount }).map((_, index) => (
            <Skeleton
              key={index}
              width={posterWidth}
              height={r.posterHeight(posterWidth)}
            />
          ))}
        </View>
      ) : null}

      {/* Error */}
      {!loading && error && items.length === 0 ? (
        <View style={{ paddingHorizontal: r.gutter }}>
          <StateView
            kind="error"
            title={`Couldn't load anticipated ${isMovie ? 'movies' : 'shows'}`}
            message={error}
            onRetry={onRetry}
          />
        </View>
      ) : null}

      {/* Empty */}
      {!loading && !error && items.length === 0 ? (
        <View style={{ paddingHorizontal: r.gutter }}>
          <StateView
            kind="empty"
            title={`No anticipated ${isMovie ? 'movies' : 'shows'} found`}
            message="Check back later for upcoming titles."
          />
        </View>
      ) : null}

      {/* Posters */}
      {!loading && items.length > 0 ? (
        <FlatList
          horizontal
          data={items}
          keyExtractor={keyOf}
          renderItem={renderItem}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            gap,
            paddingHorizontal: r.gutter,
          }}
          initialNumToRender={skeletonCount}
          windowSize={5}
        />
      ) : null}
    </View>
  );
}
