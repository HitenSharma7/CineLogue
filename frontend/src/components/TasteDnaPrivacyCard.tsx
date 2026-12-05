
import React, { useEffect, useState } from 'react';
import { Switch, View } from 'react-native';
import { useAuth } from '@clerk/expo';

import { AppText } from '@/components/AppText';
import { RADII, SPACING } from '@/constants/layout';
import { updateTasteDnaPrivacy } from '@/services/tasteDnaService';
import { useTheme } from '@/styles/ThemeProvider';

type Props = {
  initialIsPublic: boolean;
};

export function TasteDnaPrivacyCard({ initialIsPublic }: Props) {
  const { getToken } = useAuth();
  const { theme } = useTheme();
  const { colors } = theme;

  const [isPublic, setIsPublic] = useState(initialIsPublic);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setIsPublic(initialIsPublic);
  }, [initialIsPublic]);

  const handlePrivacyChange = async (nextValue: boolean) => {
    if (saving) return;

    setSaving(true);
    setError(null);

    try {
      const token = await getToken();

      if (!token) {
        throw new Error('Your authentication session has expired.');
      }

      const result = await updateTasteDnaPrivacy(token, {
        tasteDnaPublic: nextValue,
      });

      setIsPublic(result.tasteDnaPublic);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to update your Taste DNA privacy.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <View
      style={{
        marginHorizontal: SPACING.lg,
        padding: SPACING.lg,
        borderRadius: RADII.xl,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        gap: SPACING.md,
      }}
    >
      <View style={{ gap: SPACING.xs }}>
        <AppText variant="heading">Taste DNA privacy</AppText>

        <AppText muted>
          Control whether other users can view your Taste DNA profile.
        </AppText>
      </View>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: SPACING.md,
        }}
      >
        <View style={{ flex: 1, gap: SPACING.xs }}>
          <AppText variant="title">
            {isPublic ? 'Public profile' : 'Private profile'}
          </AppText>

          <AppText muted variant="caption">
            {isPublic
              ? 'Other users can view your Taste DNA.'
              : 'Only you can view your Taste DNA.'}
          </AppText>
        </View>

        <Switch
          value={isPublic}
          onValueChange={handlePrivacyChange}
          disabled={saving}
          trackColor={{
            false: colors.border,
            true: colors.accent,
          }}
          thumbColor={colors.surface}
          accessibilityLabel="Make Taste DNA profile public"
          accessibilityHint="Controls whether other users can view your Taste DNA."
        />
      </View>

      {saving ? (
        <AppText muted variant="caption">
          Updating privacy settings...
        </AppText>
      ) : null}

      {error ? (
        <AppText color={colors.danger} variant="caption">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}
