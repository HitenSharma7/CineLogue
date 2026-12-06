
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  FlatList,
  Pressable,
  TextInput,
  Image,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';

import { AppText } from '@/components/AppText';
import { MoviePoster } from '@/components/MoviePoster';
import { Screen } from '@/components/Screen';
import { Skeleton } from '@/components/Skeleton';
import { StateView } from '@/components/StateView';

import { MIN_TOUCH_TARGET, RADII, SPACING } from '@/constants/layout';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useResponsive } from '@/hooks/useResponsive';
import { useTitleSearch } from '@/hooks/useTitleSearch';
import { searchUsers, type UserSearchResult } from '@/services/usersService';

import {
  detailsRouteParams,
  isValidQuery,
  MIN_QUERY,
  MAX_QUERY,
} from '@/services/movieService';

import { useTheme } from '@/styles/ThemeProvider';
import type { TitleSummary, TitleType } from '@/type/movie';

type Scope = 'all' | 'movie' | 'series' | 'people';

const SCOPES: { key: Scope; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'movie', label: 'Movies' },
  { key: 'series', label: 'Series' },
  { key: 'people', label: 'People' },
];

const POPULAR_TITLES = [
  'Dhurandhar',
  '12th Fail',
  'Laapataa Ladies',
  'Stree 2',
  'Maharaja',
  'Kill',
  'Tumbbad',
  'Andhadhun',
  'Drishyam 2',
  'Gangs of Wasseypur',
  'Kantara',
  'Sita Ramam',
  'Dangal',
  '3 Idiots',
  'Zindagi Na Milegi Dobara',
  'The Family Man',
  'Panchayat',
  'Paatal Lok',
  'Mirzapur',
  'Scam 1992',
  'Sacred Games',
  'Farzi',
  'Breaking Bad',
  'Better Call Saul',
  'Dark',
  'Stranger Things',
  'The Last of Us',
  'Severance',
  'Succession',
  'The Bear',
  'Chernobyl',
  'Game of Thrones',
  'House of the Dragon',
  'The Sopranos',
  'The Wire',
  'Interstellar',
  'Inception',
  'The Dark Knight',
  'Oppenheimer',
  'Dune: Part Two',
  'Parasite',
  'Whiplash',
  'Fight Club',
  'Se7en',
  'The Prestige',
  'Arrival',
  'Blade Runner 2049',
  'Mad Max: Fury Road',
  'Spider-Man: Across the Spider-Verse',
  'Everything Everywhere All at Once',
  'Get Out',
  'Prisoners',
  'Gone Girl',
  'Shutter Island',
  'The Shawshank Redemption',
  'Pulp Fiction',
  'Goodfellas',
  'The Godfather',
  'Arcane',
  'The Queen’s Gambit',
];

const STARTER_PICKS = [
  {
    title: 'Interstellar',
    category: 'SCI-FI',
    description: 'For the nights you want to think bigger.',
    index: '01',
  },
  {
    title: 'Drishyam 2',
    category: 'THRILLER',
    description: 'Every detail has a reason.',
    index: '02',
  },
  {
    title: '12th Fail',
    category: 'DRAMA',
    description: 'A story that stays with you.',
    index: '03',
  },
  {
    title: 'The Dark Knight',
    category: 'CRIME',
    description: 'When the line between right and wrong blurs.',
    index: '04',
  },
  {
    title: 'Andhadhun',
    category: 'MYSTERY',
    description: 'Nothing is quite what it seems.',
    index: '05',
  },
  {
    title: 'The Family Man',
    category: 'SERIES',
    description: 'An ordinary life. An extraordinary secret.',
    index: '06',
  },
];

const MOOD_SEARCHES = [
  { label: 'Mind-bending', query: 'Inception' },
  { label: 'Edge of your seat', query: 'Prisoners' },
  { label: 'Slow burn', query: 'Dark' },
  { label: 'Indian stories', query: '12th Fail' },
  { label: 'Crime and mystery', query: 'Se7en' },
  { label: 'Other worlds', query: 'Dune' },
];

type TickerProps = {
  onSelect: (title: string) => void;
  color: string;
  accentColor: string;
  borderColor: string;
  backgroundColor: string;
};

function PopularSearchTicker({
  onSelect,
  color,
  accentColor,
  borderColor,
  backgroundColor,
}: TickerProps) {
  const translateX = useRef(new Animated.Value(0)).current;
  const [trackWidth, setTrackWidth] = useState(0);

  useEffect(() => {
    if (trackWidth <= 0) return;

    translateX.setValue(0);

    const animation = Animated.loop(
      Animated.timing(translateX, {
        toValue: -trackWidth,
        duration: Math.max(30000, trackWidth * 40),
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );

    animation.start();

    return () => animation.stop();
  }, [trackWidth, translateX]);

  const renderTrack = (suffix: string, measure = false) => (
    <View
      key={suffix}
      onLayout={
        measure
          ? (event) =>
              setTrackWidth(event.nativeEvent.layout.width)
          : undefined
      }
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        flexShrink: 0,
      }}
    >
      {POPULAR_TITLES.map((title, index) => (
        <React.Fragment key={`${suffix}-${title}`}>
          <Pressable
            onPress={() => onSelect(title)}
            accessibilityRole="button"
            accessibilityLabel={`Search ${title}`}
            hitSlop={8}
            style={({ pressed }) => ({
              paddingHorizontal: SPACING.lg,
              paddingVertical: SPACING.md,
              opacity: pressed ? 0.55 : 1,
            })}
          >
            <AppText
              variant="display"
              color={color}
              style={{
                fontSize: 19,
                lineHeight: 27,
                fontWeight: '500',
                letterSpacing: -0.25,
              }}
            >
              {title}
            </AppText>
          </Pressable>

          {index !== POPULAR_TITLES.length - 1 ? (
            <View
              style={{
                width: 22,
                height: 1.5,
                borderRadius: RADII.pill,
                backgroundColor: accentColor,
                opacity: 0.8,
              }}
            />
          ) : null}
        </React.Fragment>
      ))}
    </View>
  );

  return (
    <View
      style={{
        position: 'relative',
        overflow: 'hidden',
        backgroundColor,
        borderTopWidth: 1,
        borderBottomWidth: 1,
        borderColor,
        paddingVertical: SPACING.xs,
      }}
    >
      <Animated.View
        style={{
          flexDirection: 'row',
          alignSelf: 'flex-start',
          transform: [{ translateX }],
        }}
      >
        {renderTrack('first', true)}
        {renderTrack('second')}
      </Animated.View>

      <LinearGradient
        pointerEvents="none"
        colors={[backgroundColor, 'transparent']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          width: 28,
        }}
      />

      <LinearGradient
        pointerEvents="none"
        colors={['transparent', backgroundColor]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={{
          position: 'absolute',
          right: 0,
          top: 0,
          bottom: 0,
          width: 28,
        }}
      />
    </View>
  );
}

export function DiscoverScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const r = useResponsive();

  const [text, setText] = useState('');
  const [scope, setScope] = useState<Scope>('all');
  const [peopleResults, setPeopleResults] = useState<UserSearchResult[]>([]);
  const [peopleLoading, setPeopleLoading] = useState(false);
  const [peopleError, setPeopleError] = useState<string | null>(null);

  const debounced = useDebouncedValue(text, 400);

  useEffect(() => {
    if (scope !== 'people') return;

    const query = debounced.trim();

    if (query.length < 2) {
      setPeopleResults([]);
      setPeopleError(null);
      setPeopleLoading(false);
      return;
    }

    let active = true;

    setPeopleLoading(true);

    searchUsers(query)
      .then((users) => {
        if (active) {
          setPeopleResults(users);
          setPeopleError(null);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setPeopleError(
            error instanceof Error
              ? error.message
              : 'Could not search members.',
          );
          setPeopleResults([]);
        }
      })
      .finally(() => {
        if (active) setPeopleLoading(false);
      });

    return () => {
      active = false;
    };
  }, [debounced, scope]);

  const type: TitleType | undefined =
    scope === 'movie' || scope === 'series'
      ? scope
      : undefined;

  const search = useTitleSearch(
    scope === 'people' ? '' : debounced,
    type,
  );

  const columns = r.gridColumns(r.isTablet ? 150 : 110);
  const posterW = r.posterWidth(columns);
  const gap = SPACING.md;

  const trimmed = text.trim();
  const validQuery = isValidQuery(trimmed);

  const tooShort =
    trimmed.length > 0 && trimmed.length < MIN_QUERY;

  const waiting =
    validQuery && trimmed !== debounced.trim();

  const showList =
    scope !== 'people' &&
    search.status === 'success' &&
    search.results.length > 0 &&
    !waiting;

  const selectTitle = useCallback((title: string) => {
    setText(title);
  }, []);

  const open = useCallback(
    (title: TitleSummary) => {
      const params = detailsRouteParams(title, type);

      if (!params) return;

      router.push({
        pathname: '/title/[id]',
        params: {
          id: params.id,
          ...(params.type ? { type: params.type } : {}),
        },
      });
    },
    [router, type],
  );

  const renderItem = useCallback(
    ({ item }: { item: TitleSummary }) => (
      <MoviePoster
        uri={item.poster}
        title={item.title}
        year={item.year}
        width={posterW}
        onPress={() => open(item)}
      />
    ),
    [posterW, open],
  );

  const keyOf = useCallback(
    (item: TitleSummary) =>
      item.ids.imdb ??
      (item.ids.tmdb
        ? `tmdb:${item.ids.tmdb}`
        : `${item.title}-${item.year ?? 'unknown'}`),
    [],
  );

  const renderStarterContent = () => (
    <View
      style={{
        paddingHorizontal: r.gutter,
        paddingTop: SPACING.xxl,
        gap: SPACING.xxl,
      }}
    >
      {/* Editorial introduction */}
      <View style={{ gap: SPACING.sm }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: SPACING.sm,
          }}
        >
          <View
            style={{
              width: 24,
              height: 2,
              backgroundColor: theme.colors.accent,
            }}
          />

          <AppText
            variant="caption"
            color={theme.colors.accent}
          >
            THE CINELOGUE EDIT
          </AppText>
        </View>

        <AppText
          variant="display"
          color={theme.colors.text}
          style={{
            fontSize: r.isTablet ? 34 : 29,
            lineHeight: r.isTablet ? 43 : 37,
          }}
        >
          Stories worth
          {'\n'}staying in for.
        </AppText>

        <AppText
          color={theme.colors.textMuted}
          style={{ maxWidth: 340, lineHeight: 22 }}
        >
          A few handpicked places to begin. Find your next
          favourite, one title at a time.
        </AppText>
      </View>

      {/* Starter picks */}
      <View style={{ gap: SPACING.lg }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <View style={{ gap: 3 }}>
            <AppText variant="title">
              Start somewhere good
            </AppText>

            <AppText
              variant="caption"
              color={theme.colors.textMuted}
            >
              A small collection of big stories
            </AppText>
          </View>

          <View
            style={{
              width: 34,
              height: 2,
              backgroundColor: theme.colors.accent,
            }}
          />
        </View>

        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: SPACING.sm,
          }}
        >
          {STARTER_PICKS.map((item) => (
            <Pressable
              key={item.title}
              onPress={() => selectTitle(item.title)}
              accessibilityRole="button"
              accessibilityLabel={`Search ${item.title}`}
              style={({ pressed }) => ({
                flexBasis: r.isTablet ? '31%' : '48%',
                flexGrow: 1,
                minWidth: 135,
                borderRadius: RADII.lg,
                padding: SPACING.md,
                backgroundColor: theme.colors.surface,
                borderWidth: 1,
                borderColor: theme.colors.border,
                opacity: pressed ? 0.72 : 1,
                transform: [{ scale: pressed ? 0.98 : 1 }],
              })}
            >
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: SPACING.md,
                }}
              >
                <AppText
                  variant="caption"
                  color={theme.colors.accent}
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {item.index}
                </AppText>

                <View
                  style={{
                    width: 18,
                    height: 2,
                    backgroundColor: theme.colors.accent,
                    opacity: 0.8,
                  }}
                />
              </View>

              <AppText
                variant="caption"
                color={theme.colors.accent}
              >
                {item.category}
              </AppText>

              <AppText
                variant="title"
                style={{
                  marginTop: 5,
                  marginBottom: 7,
                }}
              >
                {item.title}
              </AppText>

              <AppText
                variant="caption"
                color={theme.colors.textMuted}
                style={{ lineHeight: 18 }}
              >
                {item.description}
              </AppText>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Explore by mood */}
      <View style={{ gap: SPACING.lg }}>
        <View style={{ gap: 3 }}>
          <AppText variant="title">
            What are you in the mood for?
          </AppText>

          <AppText
            variant="caption"
            color={theme.colors.textMuted}
          >
            Choose a direction. We'll find a starting point.
          </AppText>
        </View>

        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: SPACING.sm,
          }}
        >
          {MOOD_SEARCHES.map((item, index) => (
            <Pressable
              key={item.label}
              onPress={() => selectTitle(item.query)}
              accessibilityRole="button"
              style={({ pressed }) => ({
                paddingHorizontal: SPACING.md,
                paddingVertical: SPACING.md,
                borderRadius: RADII.pill,
                borderWidth: 1,
                borderColor: pressed
                  ? theme.colors.accent
                  : theme.colors.border,
                backgroundColor: pressed
                  ? theme.colors.accentSoft
                  : theme.colors.surface,
                opacity: pressed ? 0.8 : 1,
              })}
            >
              <AppText
                variant="caption"
                color={
                  index === 0
                    ? theme.colors.accent
                    : theme.colors.text
                }
              >
                {item.label}
              </AppText>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Closing editorial line */}
      <View
        style={{
          borderTopWidth: 1,
          borderColor: theme.colors.border,
          paddingTop: SPACING.lg,
          paddingBottom: SPACING.xxxl,
          gap: SPACING.xs,
        }}
      >
        <AppText
          variant="display"
          color={theme.colors.textMuted}
          style={{
            fontSize: 21,
            fontStyle: 'italic',
            lineHeight: 29,
          }}
        >
          Every story leaves something behind.
        </AppText>

        <AppText
          variant="caption"
          color={theme.colors.textMuted}
        >
          Find yours on CineLogue.
        </AppText>
      </View>
    </View>
  );

  const body = useMemo(() => {
    if (scope === 'people') {
      if (trimmed.length < 2) {
        return (
          <StateView
            kind="empty"
            title="Find your people"
            message="Search by a member's name or username. Enter at least 2 characters."
          />
        );
      }

      if (peopleLoading || waiting) {
        return (
          <ActivityIndicator
            color={theme.colors.accent}
            style={{ marginTop: SPACING.xl }}
          />
        );
      }

      if (peopleError) {
        return (
          <StateView
            kind="error"
            title="Couldn't search members"
            message={peopleError}
          />
        );
      }

      if (peopleResults.length === 0) {
        return (
          <StateView
            kind="empty"
            title="No members found"
            message={`No CineLogue members matched “${trimmed}”. Try their username.`}
          />
        );
      }

      return (
        <View
          style={{
            paddingHorizontal: r.gutter,
            gap: SPACING.sm,
          }}
        >
          {peopleResults.map((person) => (
            <Pressable
              key={person.id}
              onPress={() =>
                router.push({
                  pathname: '/user/[id]',
                  params: { id: person.username },
                })
              }
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: SPACING.md,
                padding: SPACING.md,
                borderRadius: RADII.lg,
                backgroundColor: theme.colors.surface,
                borderWidth: 1,
                borderColor: theme.colors.border,
                opacity: pressed ? 0.7 : 1,
              })}
            >
              {person.avatarUrl ? (
                <Image
                  source={{ uri: person.avatarUrl }}
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 24,
                  }}
                />
              ) : (
                <View
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 24,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: theme.colors.surfaceElevated,
                  }}
                >
                  <AppText variant="title">
                    {person.displayName.charAt(0).toUpperCase()}
                  </AppText>
                </View>
              )}

              <View style={{ flex: 1, gap: 3 }}>
                <AppText variant="button">
                  {person.displayName}
                </AppText>

                <AppText
                  variant="caption"
                  color={theme.colors.textMuted}
                >
                  @{person.username}
                </AppText>
              </View>

              <AppText color={theme.colors.accent}>
                ›
              </AppText>
            </Pressable>
          ))}
        </View>
      );
    }

    if (!validQuery) {
      if (tooShort) {
        return (
          <StateView
            kind="empty"
            title="Keep typing"
            message={`Enter at least ${MIN_QUERY} characters to search.`}
          />
        );
      }

      return renderStarterContent();
    }

    if (search.status === 'loading' || waiting) {
      return (
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap,
            padding: r.gutter,
          }}
        >
          {Array.from({ length: columns * 2 }).map(
            (_, index) => (
              <Skeleton
                key={index}
                width={posterW}
                height={r.posterHeight(posterW)}
              />
            ),
          )}
        </View>
      );
    }

    if (search.status === 'error') {
      return (
        <StateView
          kind="error"
          title="Couldn't load results"
          message={search.error?.message}
          onRetry={search.retry}
        />
      );
    }

    if (
      search.status === 'success' &&
      search.results.length === 0
    ) {
      return (
        <StateView
          kind="empty"
          title="Nothing found"
          message={`We couldn't find anything for "${trimmed}". Try another title or spelling.`}
        />
      );
    }

    return null;
  }, [
    scope,
    peopleResults,
    peopleLoading,
    peopleError,
    router,
    validQuery,
    tooShort,
    r,
    theme,
    search.status,
    search.error,
    search.retry,
    search.results.length,
    waiting,
    trimmed,
    columns,
    posterW,
    gap,
  ]);

  const listHeader = (
    <View>
      {/* Header */}
      <View
        style={{
          paddingHorizontal: r.gutter,
          paddingTop: SPACING.lg,
          paddingBottom: SPACING.lg,
          gap: SPACING.lg,
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <View style={{ gap: 3 }}>
            <AppText
              variant="caption"
              color={theme.colors.accent}
            >
              CINELOGUE
            </AppText>

            <AppText
              variant="title"
              accessibilityRole="header"
            >
              Discover
            </AppText>
          </View>

          <AppText
            variant="caption"
            color={theme.colors.textMuted}
          >
            FILM & SERIES
          </AppText>
        </View>

        {/* Search field */}
        <View
          style={{
            minHeight: MIN_TOUCH_TARGET + 12,
            flexDirection: 'row',
            alignItems: 'center',
            borderRadius: RADII.lg,
            paddingHorizontal: SPACING.lg,
            backgroundColor: theme.colors.surface,
            borderWidth: 1,
            borderColor: theme.colors.border,
            gap: SPACING.sm,
          }}
        >
          <AppText
            color={theme.colors.textMuted}
            variant="title"
          >
            ⌕
          </AppText>

          <TextInput
            value={text}
            onChangeText={setText}
            maxLength={MAX_QUERY}
            placeholder={
              scope === 'people'
                ? 'Search people by name or username...'
                : 'Search movies, series...'
            }
            placeholderTextColor={theme.colors.textMuted}
            accessibilityLabel={
              scope === 'people'
                ? 'Search people by name or username'
                : 'Search movies and series'
            }
            returnKeyType="search"
            autoCorrect={false}
            autoCapitalize="none"
            clearButtonMode="never"
            style={{
              flex: 1,
              minHeight: MIN_TOUCH_TARGET,
              color: theme.colors.text,
              fontSize: 15,
            }}
          />

          {text.length > 0 ? (
            <Pressable
              onPress={() => setText('')}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              hitSlop={10}
              style={{
                minWidth: MIN_TOUCH_TARGET,
                minHeight: MIN_TOUCH_TARGET,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AppText color={theme.colors.textMuted}>
                ×
              </AppText>
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* Filters */}
      <View
        accessibilityRole="tablist"
        style={{
          flexDirection: 'row',
          gap: SPACING.sm,
          paddingHorizontal: r.gutter,
          paddingBottom: SPACING.lg,
        }}
      >
        {SCOPES.map((item) => {
          const active = item.key === scope;

          return (
            <Pressable
              key={item.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => setScope(item.key)}
              style={{
                flex: 1,
                minHeight: MIN_TOUCH_TARGET,
                paddingHorizontal: SPACING.sm,
                borderRadius: RADII.md,
                justifyContent: 'center',
                alignItems: 'center',
                backgroundColor: active
                  ? theme.colors.accent
                  : theme.colors.surface,
                borderWidth: active ? 0 : 1,
                borderColor: theme.colors.border,
              }}
            >
              <AppText
                variant="caption"
                color={
                  active
                    ? theme.colors.accentText
                    : theme.colors.text
                }
              >
                {item.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      <Pressable
        onPress={() => router.push('/people')}
        accessibilityRole="button"
        style={{
          marginHorizontal: r.gutter,
          marginBottom: SPACING.md,
          minHeight: MIN_TOUCH_TARGET,
          paddingHorizontal: SPACING.lg,
          borderRadius: RADII.md,
          borderWidth: 1,
          borderColor: theme.colors.border,
          backgroundColor: theme.colors.surface,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <View style={{ gap: 2 }}>
          <AppText variant="button">
            Find CineLogue members
          </AppText>

          <AppText variant="caption" muted>
            Discover people and explore their profiles
          </AppText>
        </View>

        <AppText color={theme.colors.accent}>
          Explore  ›
        </AppText>
      </Pressable>

      {/* Moving cinematic title ribbon */}
      {!validQuery && scope !== 'people' ? (
        <PopularSearchTicker
          onSelect={selectTitle}
          color={theme.colors.text}
          accentColor={theme.colors.accent}
          borderColor={theme.colors.border}
          backgroundColor={theme.colors.surface}
        />
      ) : null}
    </View>
  );

  return (
    <Screen>
      <FlatList
        key={`discover-${columns}`}
        style={{ flex: 1 }}
        data={showList ? search.results : []}
        keyExtractor={keyOf}
        renderItem={renderItem}
        numColumns={columns}
        columnWrapperStyle={
          columns > 1
            ? {
                gap,
                paddingHorizontal: r.gutter,
              }
            : undefined
        }
        ListHeaderComponent={listHeader}
        ListEmptyComponent={body ?? undefined}
        contentContainerStyle={{
          gap: SPACING.lg,
          paddingBottom: SPACING.xxxl,
          flexGrow: 1,
        }}
        ListHeaderComponentStyle={{
          marginBottom: SPACING.md,
        }}
        ListFooterComponent={
          showList && search.loadingMore ? (
            <ActivityIndicator
              style={{ padding: SPACING.lg }}
              color={theme.colors.accent}
              accessibilityLabel="Loading more"
            />
          ) : undefined
        }
        onEndReached={
          showList ? search.loadMore : undefined
        }
        onEndReachedThreshold={0.6}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={columns * 3}
        windowSize={7}
        removeClippedSubviews={false}
      />
    </Screen>
  );
}
