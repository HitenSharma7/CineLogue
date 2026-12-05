
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { AppText } from '@/components/AppText';
import { AppButton } from '@/components/AppButton';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { StateView } from '@/components/StateView';

import { SPACING } from '@/constants/layout';
import { useTheme } from '@/styles/ThemeProvider';

import {
  getUserProfile,
  getUserRatings,
  getUserReviews,
  type UserProfile,
  type UserStats,
  type UserReview,
  type UserRating,
} from '@/services/usersService';

import { ApiError } from '@/services/apiClient';

type PublicProfile = UserProfile & {
  stats: UserStats;
};

export function UserProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { theme } = useTheme();
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [reviews, setReviews] = useState<UserReview[]>([]);
  const [ratings, setRatings] = useState<UserRating[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id || typeof id !== "string") {
      setError("This profile link is invalid.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [p, r, a] = await Promise.all([getUserProfile(id), getUserReviews(id), getUserRatings(id)]);
      setProfile(p);
      setReviews(r);
      setRatings(a);
    } catch (e) {
      setError(e instanceof ApiError && e.status === 404 ? "This CineLogue user could not be found." : e instanceof Error ? e.message : "Could not load this profile.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { void load(); }, [load]);

  if (loading) return <Screen><ScreenHeader title="Profile" /><View style={{ flex: 1, justifyContent: "center" }}><ActivityIndicator size="large" color={theme.colors.accent} /></View></Screen>;
  if (error || !profile) return <Screen><ScreenHeader title="Profile" /><StateView kind="error" title="Profile unavailable" message={error ?? "Could not load this profile."} onRetry={() => void load()} /></Screen>;

  return (
    <Screen>
      <ScreenHeader title="Profile" />
      <StateView
        kind="pending"
        title="User profiles aren't connected yet"
        message="The public user-profile endpoint is not connected yet."
      />
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return <View style={{ alignItems: "center", gap: 4 }}><AppText variant="heading">{value}</AppText><AppText muted>{label}</AppText></View>;
}
