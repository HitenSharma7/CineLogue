import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Image, ScrollView, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { AppText } from "@/components/AppText";
import { AppButton } from "@/components/AppButton";
import { Screen } from "@/components/Screen";
import { ScreenHeader } from "@/components/ScreenHeader";
import { StateView } from "@/components/StateView";
import { SPACING } from "@/constants/layout";
import { useTheme } from "@/styles/ThemeProvider";
import { getUserProfile, getUserRatings, getUserReviews, type UserProfile, type UserStats, type UserReview, type UserRating } from "@/services/usersService";
import { ApiError } from "@/services/apiClient";

type PublicProfile = UserProfile & { stats: UserStats };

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
      <ScrollView contentContainerStyle={{ padding: SPACING.xl, gap: SPACING.lg, paddingBottom: 48 }} showsVerticalScrollIndicator={false}>
        <View style={{ alignItems: "center", gap: SPACING.sm }}>
          {profile.avatarUrl ? <Image source={{ uri: profile.avatarUrl }} style={{ width: 104, height: 104, borderRadius: 52, backgroundColor: theme.colors.surfaceElevated }} /> : <View style={{ width: 104, height: 104, borderRadius: 52, backgroundColor: theme.colors.surfaceElevated, alignItems: "center", justifyContent: "center" }}><AppText variant="title">{profile.displayName.charAt(0).toUpperCase()}</AppText></View>}
          <AppText variant="title">{profile.displayName}</AppText>
          <AppText muted>@{profile.username}</AppText>
          {profile.bio ? <AppText>{profile.bio}</AppText> : null}
        </View>

        <View style={{ flexDirection: "row", justifyContent: "space-around", paddingVertical: SPACING.md, backgroundColor: theme.colors.surface, borderRadius: 16 }}>
          <Stat label="Reviews" value={profile.stats.reviews} />
          <Stat label="Ratings" value={profile.stats.ratings} />
          <Stat label="Watchlist" value={profile.stats.watchlist} />
          <Stat label="Watched" value={profile.stats.watched} />
        </View>

        <AppText variant="heading">Reviews</AppText>
        {reviews.length ? reviews.map(item => (
          <View key={item.id} style={{ padding: SPACING.md, gap: SPACING.xs, backgroundColor: theme.colors.surface, borderRadius: 14 }}>
            <AppText variant="heading">{item.mediaItem.title}{item.mediaItem.year ? ` (${item.mediaItem.year})` : ""}</AppText>
            <AppText>{item.content}</AppText>
            <AppText muted>{item._count.likes} likes</AppText>
          </View>
        )) : <AppText muted>No reviews yet.</AppText>}

        <AppText variant="heading">Ratings</AppText>
        {ratings.length ? ratings.map(item => (
          <View key={item.id} style={{ flexDirection: "row", justifyContent: "space-between", padding: SPACING.md, backgroundColor: theme.colors.surface, borderRadius: 12 }}>
            <AppText>{item.mediaItem.title}</AppText>
            <AppText>{item.value.toFixed(1)} / 10</AppText>
          </View>
        )) : <AppText muted>No ratings yet.</AppText>}
        <AppButton label="Back" variant="ghost" onPress={() => router.back()} />
      </ScrollView>
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return <View style={{ alignItems: "center", gap: 4 }}><AppText variant="heading">{value}</AppText><AppText muted>{label}</AppText></View>;
}
