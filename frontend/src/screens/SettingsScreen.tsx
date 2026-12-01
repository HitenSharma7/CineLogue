import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';

import {
  THEME_GROUPS,
  THEMES,
} from '@/constants/themes';
import { RADII, SPACING } from '@/constants/layout';

import { useReducedMotionPref } from '@/hooks/useReducedMotionPref';
import { useTheme } from '@/styles/ThemeProvider';

import type { ThemeId } from '@/constants/themes';
import type { AppTheme } from '@/type/theme';

// ─── Constants ────────────────────────────────────────────────────────────────

const THEME_DESCRIPTIONS: Record<ThemeId, string> = {
  'dark-knight': 'Premium cinematic darkness · Warm gold',
  'grand-budapest': 'Elegant warm light · Burgundy',
  'neon-noir': 'Futuristic dark · Electric blue',
};

// ─── Theme Preview ───────────────────────────────────────────────────────────

type ThemePreviewCardProps = {
  themeId: ThemeId;
  selected: boolean;
  currentTheme: AppTheme<ThemeId>;
  onSelect: (themeId: ThemeId) => void;
};

function ThemePreviewCard({
  themeId,
  selected,
  currentTheme,
  onSelect,
}: ThemePreviewCardProps) {
  const selectedTheme = THEMES[themeId];
  const { colors } = selectedTheme;

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={`${selectedTheme.label}, ${THEME_DESCRIPTIONS[themeId]}`}
      onPress={() => onSelect(themeId)}
      style={{
        borderRadius: RADII.xl ?? RADII.lg,
        overflow: 'hidden',
        borderWidth: selected ? 2 : 1,
        borderColor: selected
          ? colors.accent
          : currentTheme.colors.border,
        backgroundColor: colors.surface,
      }}
    >
      {/* Theme preview */}
      <View
        style={{
          height: 112,
          backgroundColor: colors.background,
          padding: 12,
          flexDirection: 'row',
          gap: 10,
        }}
      >
        {/* Poster */}
        <View
          style={{
            width: 65,
            borderRadius: 8,
            backgroundColor: colors.surfaceElevated,
            justifyContent: 'flex-end',
            padding: 7,
            overflow: 'hidden',
          }}
        >
          <View
            style={{
              position: 'absolute',
              top: 12,
              left: 12,
              right: 12,
              height: 35,
              borderRadius: 30,
              backgroundColor: colors.accentSoft,
            }}
          />

          <View
            style={{
              height: 5,
              width: '75%',
              backgroundColor: colors.accent,
              borderRadius: 4,
              marginBottom: 4,
            }}
          />

          <View
            style={{
              height: 3,
              width: '50%',
              backgroundColor: colors.textMuted,
              borderRadius: 4,
            }}
          />
        </View>

        {/* Mini interface */}
        <View style={{ flex: 1, gap: 7 }}>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <View
              style={{
                width: 65,
                height: 7,
                borderRadius: 4,
                backgroundColor: colors.text,
              }}
            />

            <View
              style={{
                width: 22,
                height: 22,
                borderRadius: 11,
                backgroundColor: colors.accent,
              }}
            />
          </View>

          <View
            style={{
              height: 32,
              borderRadius: 8,
              backgroundColor: colors.surfaceElevated,
              padding: 6,
              justifyContent: 'center',
              gap: 4,
            }}
          >
            <View
              style={{
                height: 4,
                width: '70%',
                borderRadius: 3,
                backgroundColor: colors.text,
              }}
            />

            <View
              style={{
                height: 3,
                width: '45%',
                borderRadius: 3,
                backgroundColor: colors.textMuted,
              }}
            />
          </View>

          <View style={{ flexDirection: 'row', gap: 5 }}>
            {[0, 1, 2].map((item) => (
              <View
                key={item}
                style={{
                  flex: 1,
                  height: 23,
                  borderRadius: 6,
                  backgroundColor: colors.surfaceElevated,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              />
            ))}
          </View>
        </View>
      </View>

      {/* Theme information */}
      <View
        style={{
          paddingHorizontal: 14,
          paddingVertical: 13,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: colors.surface,
        }}
      >
        <View style={{ flex: 1, gap: 3 }}>
          <AppText color={colors.text}>
            {selectedTheme.label}
          </AppText>

          <AppText
            color={colors.textMuted}
            variant="caption"
          >
            {THEME_DESCRIPTIONS[themeId]}
          </AppText>
        </View>

        {/* Color palette + selection */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 5,
            marginLeft: 10,
          }}
        >
          {[colors.accent, colors.accentSoft, colors.surfaceElevated].map(
            (swatch, index) => (
              <View
                key={index}
                style={{
                  width: 17,
                  height: 17,
                  borderRadius: 9,
                  backgroundColor: swatch,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              />
            ),
          )}

          {selected && (
            <View
              style={{
                marginLeft: 6,
                width: 25,
                height: 25,
                borderRadius: 13,
                backgroundColor: colors.accent,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AppText color={colors.accentText}>
                ✓
              </AppText>
            </View>
          )}
        </View>
      </View>
    </Pressable>
  );
}

// ─── Theme Collection ────────────────────────────────────────────────────────

type ThemeGroupProps = {
  title: string;
  themeIds: ThemeId[];
  currentTheme: AppTheme<ThemeId>;
  onSelect: (themeId: ThemeId) => void;
};

function ThemeGroup({
  title,
  themeIds,
  currentTheme,
  onSelect,
}: ThemeGroupProps) {
  return (
    <View style={{ gap: SPACING.md }}>
      <View style={{ gap: 4 }}>
        <AppText variant="heading">
          {title}
        </AppText>

        <AppText muted variant="caption">
          {themeIds.length} themes
        </AppText>
      </View>

      {themeIds.map((themeId) => (
        <ThemePreviewCard
          key={themeId}
          themeId={themeId}
          selected={currentTheme.id === themeId}
          currentTheme={currentTheme}
          onSelect={onSelect}
        />
      ))}
    </View>
  );
}

// ─── Screen ─────────────────────────────────────────────────────────────────

export function SettingsScreen() {
  const { theme, setTheme } = useTheme();
  const reduce = useReducedMotionPref();

  return (
    <Screen>
      <ScreenHeader title="Settings" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          padding: SPACING.lg,
          paddingBottom: SPACING.xxl ?? SPACING.xl,
          gap: SPACING.xl,
        }}
      >
        {/* Appearance */}
        <View style={{ gap: SPACING.md }}>
          <View style={{ gap: 4 }}>
            <AppText variant="heading" accessibilityRole="header">
              Appearance
            </AppText>

            <AppText muted>
              Choose your CineLogue atmosphere.
            </AppText>
          </View>

          {THEME_GROUPS.map((group) => (
            <ThemeGroup
              key={group.title}
              title={group.title}
              themeIds={group.ids}
              currentTheme={theme}
              onSelect={setTheme}
            />
          ))}
        </View>

        {/* Accessibility */}
        <View style={{ gap: SPACING.xs }}>
          <AppText variant="heading" accessibilityRole="header">
            Accessibility
          </AppText>

          <AppText muted>
            Reduce motion follows your device setting: currently{' '}
            {reduce ? 'on' : 'off'}. Text size follows your system font size.
          </AppText>
        </View>

        {/* Account */}
        <View style={{ gap: SPACING.xs }}>
          <AppText variant="heading" accessibilityRole="header">
            Account
          </AppText>

          <AppText muted>
            Pending integration: account settings need the authentication backend.
          </AppText>
        </View>
      </ScrollView>
    </Screen>
  );
}