
import React from 'react';
import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { RADII, SPACING } from '@/constants/layout';
import { useTheme } from '@/styles/ThemeProvider';
import type { GenrePreference } from '@/type/tasteDna';

type Props = {
  genres: GenrePreference[];
};

export function TasteDnaGenreCard({ genres }: Props) {
  const { theme } = useTheme();
  const { colors } = theme;

  if (genres.length === 0) {
    return (
      <View
        style={{
          marginHorizontal: SPACING.lg,
          padding: SPACING.lg,
          borderRadius: RADII.xl,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          gap: SPACING.sm,
        }}
      >
        <AppText variant="heading">Your favourite genres</AppText>
        <AppText muted>
          Your genre preferences will appear once your viewing activity has been recorded.
        </AppText>
      </View>
    );
  }

  return (
    <View
      style={{
        marginHorizontal: SPACING.lg,
        padding: SPACING.lg,
        borderRadius: RADII.xl,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        gap: SPACING.lg,
      }}
    >
      <View style={{ gap: SPACING.xs }}>
        <AppText muted variant="caption" style={{ letterSpacing: 2, fontWeight: '700' }}>
          YOUR TASTE PROFILE
        </AppText>
        <AppText variant="heading">Your favourite genres</AppText>
        <AppText muted variant="caption">
          Based on your engagement across different titles.
        </AppText>
      </View>

      <View style={{ gap: SPACING.lg }}>
        {genres.map((genre, index) => {
          const percentage = Math.max(0, Math.min(100, genre.percentage));

          return (
            <View key={genre.genreId} style={{ gap: SPACING.sm }}>
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: SPACING.sm,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, flex: 1 }}>
                  <AppText muted variant="caption">
                    {String(index + 1).padStart(2, '0')}
                  </AppText>
                  <AppText variant="title">{genre.name}</AppText>
                </View>

                <AppText color={colors.accent} variant="caption">
                  {percentage.toFixed(1)}%
                </AppText>
              </View>

              <View
                style={{
                  height: 9,
                  borderRadius: RADII.pill,
                  backgroundColor: colors.surfaceElevated,
                  overflow: 'hidden',
                }}
              >
                <View
                  style={{
                    width: `${percentage}%`,
                    height: '100%',
                    borderRadius: RADII.pill,
                    backgroundColor: colors.accent,
                  }}
                />
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}
