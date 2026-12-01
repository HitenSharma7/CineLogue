import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { THEME_ORDER, THEMES } from '@/constants/themes';
import { MIN_TOUCH_TARGET, RADII, SPACING } from '@/constants/layout';
import { useReducedMotionPref } from '@/hooks/useReducedMotionPref';
import { useTheme } from '@/styles/ThemeProvider';

export function SettingsScreen() {
  const { theme, preference, setPreference } = useTheme();
  const reduce = useReducedMotionPref();

  return (
    <Screen>
      <ScreenHeader title="Settings" />
      <ScrollView contentContainerStyle={{ padding: SPACING.lg, gap: SPACING.xl }}>
        <View style={{ gap: SPACING.sm }}>
          <AppText variant="heading" accessibilityRole="header">Appearance</AppText>
          <AppText muted>Choose your CineLogue look.</AppText>
          <View accessibilityRole="radiogroup" style={{ borderRadius: RADII.lg, borderWidth: 1, borderColor: theme.colors.border, overflow: 'hidden' }}>
            {THEME_ORDER.map((id, idx) => {
              const selected = preference === id;
              const optionTheme = THEMES[id];
              return (
                <Pressable
                  key={id}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  onPress={() => setPreference(id)}
                  style={{
                    minHeight: MIN_TOUCH_TARGET + 8,
                    paddingHorizontal: SPACING.lg,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    backgroundColor: theme.colors.surface,
                    borderTopWidth: idx === 0 ? 0 : 1,
                    borderTopColor: theme.colors.border,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.md }}>
                    <View style={{ flexDirection: 'row', overflow: 'hidden', borderRadius: 6, borderWidth: 1, borderColor: optionTheme.colors.border }}>
                      <View style={{ width: 14, height: 24, backgroundColor: optionTheme.colors.background }} />
                      <View style={{ width: 14, height: 24, backgroundColor: optionTheme.colors.accent }} />
                      <View style={{ width: 14, height: 24, backgroundColor: optionTheme.colors.surface }} />
                    </View>
                    <AppText>{optionTheme.label}</AppText>
                  </View>
                  <AppText color={selected ? theme.colors.accent : theme.colors.textMuted}>{selected ? '✓' : ''}</AppText>
                </Pressable>
              );
            })}
          </View>
          <AppText variant="caption" muted>Your selection is saved automatically.</AppText>
        </View>
        <View style={{ gap: SPACING.xs }}>
          <AppText variant="heading" accessibilityRole="header">Accessibility</AppText>
          <AppText muted>Reduce motion follows your device setting: currently {reduce ? 'on' : 'off'}. Text size follows your system font size.</AppText>
        </View>
        <View style={{ gap: SPACING.xs }}>
          <AppText variant="heading" accessibilityRole="header">Account</AppText>
          <AppText muted>Pending integration: account settings need the authentication backend.</AppText>
        </View>
      </ScrollView>
    </Screen>
  );
}
