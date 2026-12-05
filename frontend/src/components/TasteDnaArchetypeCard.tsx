
import React from 'react';
import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { RADII, SPACING } from '@/constants/layout';
import type {
  TasteDnaArchetype,
  TasteDnaStatus,
} from '@/type/tasteDna';
import { useTheme } from '@/styles/ThemeProvider';

type Props = {
  status: TasteDnaStatus;
  archetype: TasteDnaArchetype;
};

export function TasteDnaArchetypeCard({
  status,
  archetype,
}: Props) {
  const { theme } = useTheme();
  const { colors } = theme;

  const primary = archetype.primaryArchetype;
  const secondary = archetype.secondaryArchetype;

  return (
    <View
      style={{
        marginHorizontal: SPACING.lg,
        padding: SPACING.lg,
        gap: SPACING.md,
        borderRadius: RADII.xl,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
      }}
    >
      <View style={{ gap: SPACING.xs }}>
        <AppText
          muted
          variant="caption"
          style={{
            letterSpacing: 2,
            fontWeight: '700',
          }}
        >
          YOUR TASTE DNA
        </AppText>

        <AppText variant="heading">
          Your cinematic identity
        </AppText>
      </View>

      {status === 'BUILDING_DNA' || !primary ? (
        <View
          style={{
            padding: SPACING.md,
            borderRadius: RADII.lg,
            backgroundColor: colors.accentSoft,
            gap: SPACING.sm,
          }}
        >
          <AppText
            color={colors.accent}
            variant="title"
          >
            Building your DNA
          </AppText>

          <AppText>
            Watch and rate at least 5 different titles to unlock
            your cinematic archetype.
          </AppText>

          <AppText muted variant="caption">
            {archetype.eligibleTitleCount} of 5 eligible titles
          </AppText>
        </View>
      ) : (
        <>
          <View
            style={{
              padding: SPACING.lg,
              borderRadius: RADII.lg,
              backgroundColor: colors.accentSoft,
              gap: SPACING.sm,
            }}
          >
            <AppText
              color={colors.accent}
              variant="caption"
              style={{
                fontWeight: '700',
                letterSpacing: 1.5,
              }}
            >
              YOUR PRIMARY ARCHETYPE
            </AppText>

            <AppText variant="display">
              {primary.name}
            </AppText>

            <AppText>
              {primary.explanation}
            </AppText>

            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: SPACING.sm,
              }}
            >
              <AppText muted variant="caption">
                Confidence: {archetype.confidence}
              </AppText>

              <AppText
                color={colors.accent}
                variant="caption"
              >
                {Math.round(primary.score)} / 100
              </AppText>
            </View>
          </View>

          {secondary ? (
            <View
              style={{
                padding: SPACING.md,
                borderRadius: RADII.lg,
                borderWidth: 1,
                borderColor: colors.border,
                gap: SPACING.xs,
              }}
            >
              <AppText muted variant="caption">
                SECONDARY ARCHETYPE
              </AppText>

              <AppText variant="title">
                {secondary.name}
              </AppText>

              <AppText muted variant="caption">
                {Math.round(secondary.score)} / 100
              </AppText>
            </View>
          ) : null}

          <AppText muted variant="caption">
            Based on {archetype.eligibleTitleCount} distinct watched
            or rated titles.
          </AppText>
        </>
      )}
    </View>
  );
}
