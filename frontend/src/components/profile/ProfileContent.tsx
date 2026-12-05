import React, { type ReactNode } from 'react';
import { Image, ScrollView, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { RADII, SPACING } from '@/constants/layout';
import type { UserProfile, UserRating, UserReview, UserStats } from '@/services/usersService';
import { useTheme } from '@/styles/ThemeProvider';

export type ProfilePresentationData = {
  profile: UserProfile & { stats: UserStats };
  reviews: UserReview[];
  ratings: UserRating[];
};

type Props = {
  data: ProfilePresentationData;
  headerActions?: ReactNode;
  relationshipActions?: ReactNode;
  ownerActions?: ReactNode;
};

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 3 }}>
      <AppText variant="heading">{value.toLocaleString()}</AppText>
      <AppText muted>{label}</AppText>
    </View>
  );
}

/** Shared public-facing profile presentation for both the owner and visitors. */
export function ProfileContent({ data, headerActions, relationshipActions, ownerActions }: Props) {
  const { theme } = useTheme();
  const { profile, reviews, ratings } = data;
  const initials = profile.displayName.trim().charAt(0).toUpperCase() || '?';

  return (
    <Screen>
      <ScreenHeader title="Profile" />
      <ScrollView contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 48, gap: SPACING.lg }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={{ alignItems: 'center', gap: SPACING.sm }}>
          {profile.avatarUrl ? (
            <Image source={{ uri: profile.avatarUrl }} style={{ width: 104, height: 104, borderRadius: 52, backgroundColor: theme.colors.surfaceElevated }} />
          ) : (
            <View style={{ width: 104, height: 104, borderRadius: 52, backgroundColor: theme.colors.surfaceElevated, alignItems: 'center', justifyContent: 'center' }}>
              <AppText variant="title">{initials}</AppText>
            </View>
          )}
          <AppText variant="title">{profile.displayName}</AppText>
          <AppText muted>@{profile.username}</AppText>
          {profile.bio ? <AppText muted style={{ textAlign: 'center' }}>{profile.bio}</AppText> : null}
          <AppText muted>Member since {formatDate(profile.createdAt)}</AppText>
          {headerActions}
        </View>

        {relationshipActions}

        <View style={{ flexDirection: 'row', paddingVertical: SPACING.md, borderTopWidth: 1, borderBottomWidth: 1, borderColor: theme.colors.border }}>
          <Stat label="Reviews" value={profile.stats.reviews} />
          <Stat label="Ratings" value={profile.stats.ratings} />
          <Stat label="Watchlist" value={profile.stats.watchlist} />
          <Stat label="Watched" value={profile.stats.watched} />
        </View>

        <View style={{ gap: SPACING.md }}>
          <AppText variant="heading">Recent reviews</AppText>
          {reviews.length === 0 ? <AppText muted>No reviews published yet.</AppText> : reviews.map(review => (
            <View key={review.id} style={{ padding: SPACING.md, borderRadius: RADII.md, backgroundColor: theme.colors.surface, gap: SPACING.xs }}>
              <AppText variant="body" style={{ fontWeight: '600' }}>{review.mediaItem.title}{review.mediaItem.year ? ` (${review.mediaItem.year})` : ''}</AppText>
              <AppText>{review.content}</AppText>
              <AppText muted>{formatDate(review.createdAt)} · {review._count.likes} likes</AppText>
            </View>
          ))}
        </View>

        <View style={{ gap: SPACING.md }}>
          <AppText variant="heading">Recent ratings</AppText>
          {ratings.length === 0 ? <AppText muted>No ratings yet.</AppText> : ratings.map(rating => (
            <View key={rating.id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: SPACING.md, borderRadius: RADII.md, backgroundColor: theme.colors.surface }}>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText>{rating.mediaItem.title}</AppText>
                <AppText muted>{rating.mediaItem.year ?? 'Year unavailable'} · {formatDate(rating.updatedAt)}</AppText>
              </View>
              <AppText variant="heading">{rating.value}</AppText>
            </View>
          ))}
        </View>

        {ownerActions}
      </ScrollView>
    </Screen>
  );
}
