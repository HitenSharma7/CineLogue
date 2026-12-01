import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';

import { THEME_ORDER, THEMES } from '@/constants/themes';
import { MIN_TOUCH_TARGET, RADII, SPACING } from '@/constants/layout';

import { useReducedMotionPref } from '@/hooks/useReducedMotionPref';
import { useTheme } from '@/styles/ThemeProvider';

import type { ThemePreference } from '@/constants/themes';

export function SettingsScreen() {
  const { theme, preference, setPreference } = useTheme();
  const reduce = useReducedMotionPref();

  const options: { key: ThemePreference; label: string }[] =
    THEME_ORDER.map((id) => ({
      key: id as ThemePreference,
      label: THEMES[id].label,
    }));

  return (
    <Screen>
      <ScreenHeader title="Settings" />

      <ScrollView
        contentContainerStyle={{
          padding: SPACING.lg,
          gap: SPACING.xl,
        }}
      >
        {/* Appearance */}
        <View style={{ gap: SPACING.sm }}>
          <AppText variant="heading" accessibilityRole="header">
            Appearance
          </AppText>

          <View
            accessibilityRole="radiogroup"
            style={{
              borderRadius: RADII.lg,
              borderWidth: 1,
              borderColor: theme.colors.border,
              overflow: 'hidden',
            }}
          >
            {options.map((option, idx) => {
              const selected = preference === option.key;

              return (
                <Pressable
                  key={option.key}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  onPress={() => setPreference(option.key)}
                  style={{
                    minHeight: MIN_TOUCH_TARGET + 6,
                    paddingHorizontal: SPACING.lg,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    backgroundColor: theme.colors.surface,
                    borderTopWidth: idx === 0 ? 0 : 1,
                    borderTopColor: theme.colors.border,
                  }}
                >
                  <AppText>{option.label}</AppText>

                  <AppText color={theme.colors.accent}>
                    {selected ? '✓' : ''}
                  </AppText>
                </Pressable>
              );
            })}
          </View>

          <AppText variant="caption" muted>
            Choose the appearance you prefer. Your selection is saved
            automatically.
          </AppText>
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
            Pending integration: account settings need the authentication
            backend.
          </AppText>
        </View>
      </ScrollView>
    </Screen>
  );
}