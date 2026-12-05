
import React from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';

import { AppButton } from '@/components/AppButton';
import { AppText } from '@/components/AppText';
import { Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';

import { SPACING } from '@/constants/layout';
import { useMyTasteDna } from '@/hooks/useMyTasteDna';
import { TasteDnaArchetypeCard } from '@/components/TasteDnaArchetypeCard';
import { TasteDnaInsightsCard } from '@/components/TasteDnaInsightsCard';
import { TasteDnaGenreCard } from '@/components/TasteDnaGenreCard';
import { TasteDnaPrivacyCard } from '@/components/TasteDnaPrivacyCard';

export function ProfileScreen() {
  const router = useRouter();
  const tasteDna = useMyTasteDna();

  return (
    <Screen>
      <AppText
        variant="title"
        accessibilityRole="header"
        style={{ padding: SPACING.lg }}
      >
        Profile
      </AppText>

      {tasteDna.status === 'loading' ? (
        <StateView
          kind="loading"
          title="Loading your Taste DNA"
          message="Analysing your viewing preferences..."
        />
      ) : tasteDna.status === 'unauthenticated' ? (
        <>
          <StateView
            kind="pending"
            title="Sign in to see your profile"
            message="Your Taste DNA and personal profile are available after signing in."
          />

          <View
            style={{
              paddingHorizontal: SPACING.xl,
              gap: SPACING.md,
            }}
          >
            <AppButton
              label="Sign in"
              onPress={() => router.push('/login')}
            />

            <AppButton
              label="Create account"
              variant="ghost"
              onPress={() => router.push('/signup')}
            />
          </View>
        </>
      ) : tasteDna.status === 'error' ? (
        <StateView
          kind="error"
          title="Couldn't load your Taste DNA"
          message={tasteDna.message}
          onRetry={tasteDna.retry}
        />
      ) : (
        <View style={{ paddingVertical: SPACING.md, gap: SPACING.lg }}>
  <View style={{ paddingHorizontal: SPACING.lg }}>
    <AppText variant="heading">
      @{tasteDna.data.profile.username}
    </AppText>
  </View>

  <TasteDnaArchetypeCard
    status={tasteDna.data.status}
    archetype={tasteDna.data.archetype}
  />
  <TasteDnaInsightsCard
  personality={tasteDna.data.ratingPersonality}
  statistics={tasteDna.data.statistics}
/>
<TasteDnaGenreCard
  genres={tasteDna.data.genrePreferences}
/>
<TasteDnaPrivacyCard
  initialIsPublic={tasteDna.data.profile.tasteDnaPublic}
/>
</View>
      )}

      <View
        style={{
          paddingHorizontal: SPACING.xl,
          paddingVertical: SPACING.md,
          gap: SPACING.md,
        }}
      >
        <AppButton
          label="Settings"
          variant="ghost"
          onPress={() => router.push('/settings')}
        />
      </View>
    </Screen>
  );
}
