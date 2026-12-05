
import React from 'react';
import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { RADII, SPACING } from '@/constants/layout';
import { useTheme } from '@/styles/ThemeProvider';
import type {
  TasteDnaRatingPersonality,
  TasteDnaStatistics,
} from '@/type/tasteDna';

type Props = {
  personality: TasteDnaRatingPersonality;
  statistics: TasteDnaStatistics;
};

export function TasteDnaInsightsCard({
  personality,
  statistics,
}: Props) {
  const { theme } = useTheme();
  const { colors } = theme;

  const stats = [
    { label: 'Titles watched', value: statistics.uniqueWatchedTitles },
    { label: 'Total watches', value: statistics.totalWatches },
    { label: 'Movies', value: statistics.moviesWatched },
    { label: 'Series', value: statistics.seriesWatched },
    { label: 'Rated', value: statistics.ratedTitles },
    { label: 'Reviews', value: statistics.reviewedTitles },
    { label: 'Watchlist', value: statistics.activeWatchlistTitles },
  ];

  const personalityName: Record<
    NonNullable<TasteDnaRatingPersonality['personality']>,
    string
  > = {
    GENEROUS_RATER: 'Generous Rater',
    BALANCED_CRITIC: 'Balanced Critic',
    HARSH_CRITIC: 'Harsh Critic',
    SELECTIVE_VIEWER: 'Selective Viewer',
  };

  return (
    <View
      style={{
        marginHorizontal: SPACING.lg,
        padding: SPACING.lg,
        gap: SPACING.lg,
        borderRadius: RADII.xl,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
      }}
    >
      <View style={{ gap: SPACING.xs }}>
        <AppText muted variant="caption" style={{ letterSpacing: 2, fontWeight: '700' }}>
          YOUR VIEWING PROFILE
        </AppText>
        <AppText variant="heading">Your rating personality</AppText>
      </View>

      <View
        style={{
          padding: SPACING.md,
          borderRadius: RADII.lg,
          backgroundColor: colors.accentSoft,
          gap: SPACING.sm,
        }}
      >
        {personality.status === 'BUILDING_PROFILE' ||
        !personality.personality ? (
          <>
            <AppText color={colors.accent} variant="title">
              Building your rating profile
            </AppText>
            <AppText>
              Rate at least 5 different titles to discover your rating personality.
            </AppText>
          </>
        ) : (
          <>
            <AppText muted variant="caption">
              YOUR RATING STYLE
            </AppText>
            <AppText variant="title" color={colors.accent}>
              {personalityName[personality.personality]}
            </AppText>
            <AppText>{personality.explanation}</AppText>
          </>
        )}

        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: SPACING.md,
          }}
        >
          <View style={{ gap: SPACING.xs }}>
            <AppText muted variant="caption">Average rating</AppText>
            <AppText variant="title">
              {personality.averageRating === null
                ? '—'
                : `${personality.averageRating.toFixed(1)} / 5`}
            </AppText>
          </View>

          <View style={{ gap: SPACING.xs }}>
            <AppText muted variant="caption">Rating coverage</AppText>
            <AppText variant="title">
              {personality.ratingCoveragePercentage.toFixed(1)}%
            </AppText>
          </View>
        </View>
      </View>

      <View style={{ gap: SPACING.md }}>
        <AppText variant="title">Your activity</AppText>

        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: SPACING.sm,
          }}
        >
          {stats.map((item) => (
            <View
              key={item.label}
              style={{
                width: '48%',
                flexGrow: 1,
                padding: SPACING.md,
                borderRadius: RADII.md,
                backgroundColor: colors.surfaceElevated,
                borderWidth: 1,
                borderColor: colors.border,
                gap: SPACING.xs,
              }}
            >
              <AppText muted variant="caption">
                {item.label}
              </AppText>
              <AppText variant="title">
                {item.value}
              </AppText>
            </View>
          ))}
        </View>
      </View>

      {statistics.mostEngagedGenre ? (
        <View style={{ gap: SPACING.xs }}>
          <AppText muted variant="caption">MOST ENGAGED GENRE</AppText>
          <AppText variant="title">
            {statistics.mostEngagedGenre.name}
          </AppText>
        </View>
      ) : null}
    </View>
  );
}
