import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, ScrollView, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useAuth } from '@clerk/expo';

import { AppButton } from '@/components/AppButton';
import { AppText } from '@/components/AppText';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { StateView } from '@/components/StateView';
import { RADII, SPACING } from '@/constants/layout';
import { ApiError } from '@/services/apiClient';
import {
  getMyProfile,
  getUserProfile,
  getUserRatings,
  getUserReviews,
  type UserProfile,
  type UserRating,
  type UserReview,
  type UserStats,
} from '@/services/usersService';
import {
  acceptFriendRequest,
  cancelFriendRequest,
  getRelationship,
  rejectFriendRequest,
  removeFriend,
  sendFriendRequest,
  type RelationshipStatus,
} from '@/services/socialService';
import { useTheme } from '@/styles/ThemeProvider';

type PublicProfile = UserProfile & { stats: UserStats };
type Relationship = { status: RelationshipStatus; requestId: string | null };

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 3 }}>
      <AppText variant="heading">{value.toLocaleString()}</AppText>
      <AppText muted>{label}</AppText>
    </View>
  );
}

export function UserProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const username = Array.isArray(id) ? id[0] : id;
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const { theme } = useTheme();

  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [reviews, setReviews] = useState<UserReview[]>([]);
  const [ratings, setRatings] = useState<UserRating[]>([]);
  const [relationship, setRelationship] = useState<Relationship | null>(null);
  const [isOwnProfile, setIsOwnProfile] = useState(false);
  const [loading, setLoading] = useState(true);
  const [actionBusy, setActionBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Keep auth values current without recreating the profile-loading callbacks.
  const getTokenRef = React.useRef(getToken);
  const isSignedInRef = React.useRef(isSignedIn);
  const inFlightRef = React.useRef<{ username: string; requestId: number } | null>(null);
  const requestIdRef = React.useRef(0);

  getTokenRef.current = getToken;
  isSignedInRef.current = isSignedIn;

  const loadRelationship = useCallback(async (userId: string) => {
    if (!isSignedInRef.current) {
      setRelationship(null);
      setIsOwnProfile(false);
      return;
    }

    const token = await getTokenRef.current();
    if (!token) {
      setRelationship(null);
      setIsOwnProfile(false);
      return;
    }

    // Check ownership before calling the relationship endpoint.
    const me = await getMyProfile(token);
    const ownProfile = me.id === userId;

    setIsOwnProfile(ownProfile);

    if (ownProfile) {
      setRelationship(null);
      return;
    }

    const result = await getRelationship(token, userId);
    setRelationship(result);
  }, []);

  const loadProfile = useCallback(async () => {
    if (!username) {
      setError('This profile link is missing a username.');
      setLoading(false);
      return;
    }

    // Prevent duplicate requests for the same username (including dev effect replay).
    if (inFlightRef.current?.username === username) {
      return;
    }

    const requestId = ++requestIdRef.current;
    inFlightRef.current = { username, requestId };

    setLoading(true);
    setError(null);

    try {
      const [publicProfile, recentReviews, recentRatings] = await Promise.all([
        getUserProfile(username),
        getUserReviews(username),
        getUserRatings(username),
      ]);

      // Ignore responses from an older route/request.
      if (requestIdRef.current !== requestId) return;

      setProfile(publicProfile);
      setReviews(recentReviews);
      setRatings(recentRatings);

      try {
        await loadRelationship(publicProfile.id);
      } catch {
        // Public profile content remains available if social state cannot load.
        if (requestIdRef.current === requestId) {
          setRelationship(null);
        }
      }
    } catch (e) {
      if (requestIdRef.current === requestId) {
        setError(e instanceof Error ? e.message : 'Could not load this profile.');
      }
    } finally {
      if (requestIdRef.current === requestId) {
        inFlightRef.current = null;
        setLoading(false);
      }
    }
  }, [loadRelationship, username]);

  useEffect(() => {
    void loadProfile();

    return () => {
      // Invalidate an older request when the route username changes/unmounts.
      requestIdRef.current += 1;
      inFlightRef.current = null;
    };
  }, [loadProfile]);

  const runRelationshipAction = async (action: 'request' | 'accept' | 'reject' | 'cancel' | 'remove') => {
    if (!profile || actionBusy) return;
    setActionBusy(true);
    try {
      const token = await getToken();
      if (!token) throw new ApiError('http', 'Sign in to connect with other members.', 401);

      if (action === 'request') await sendFriendRequest(token, profile.id);
      if (action === 'accept' && relationship?.requestId) await acceptFriendRequest(token, relationship.requestId);
      if (action === 'reject' && relationship?.requestId) await rejectFriendRequest(token, relationship.requestId);
      if (action === 'cancel' && relationship?.requestId) await cancelFriendRequest(token, relationship.requestId);
      if (action === 'remove') await removeFriend(token, profile.id);

      await loadRelationship(profile.id);
    } catch (e) {
      Alert.alert('Could not update connection', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setActionBusy(false);
    }
  };

  const confirmRemoveFriend = () => Alert.alert(
    'Remove friend?',
    `You and ${profile?.displayName ?? 'this member'} will no longer be connected.`,
    [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => void runRelationshipAction('remove') },
    ],
  );

  if (!isLoaded || loading) {
    return (
      <Screen>
        <ScreenHeader title="Profile" />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" color={theme.colors.accent} />
        </View>
      </Screen>
    );
  }

  if (error || !profile) {
    return (
      <Screen>
        <ScreenHeader title="Profile" />
        <StateView
          kind="error"
          title="Profile unavailable"
          message={error ?? 'This CineLogue member could not be found.'}
          onRetry={() => void loadProfile()}
        />
      </Screen>
    );
  }

  const showFriendActions = isSignedIn && !isOwnProfile && relationship !== null;
  const avatar = profile.avatarUrl;
  const initials = profile.displayName.trim().charAt(0).toUpperCase() || '?';

  return (
    <Screen>
      <ScreenHeader title="Profile" />
      <ScrollView
        contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 48, gap: SPACING.lg }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ alignItems: 'center', gap: SPACING.sm }}>
          {avatar ? (
            <Image source={{ uri: avatar }} style={{ width: 104, height: 104, borderRadius: 52, backgroundColor: theme.colors.surfaceElevated }} />
          ) : (
            <View style={{ width: 104, height: 104, borderRadius: 52, backgroundColor: theme.colors.surfaceElevated, alignItems: 'center', justifyContent: 'center' }}>
              <AppText variant="title">{initials}</AppText>
            </View>
          )}
          <AppText variant="title">{profile.displayName}</AppText>
          <AppText muted>@{profile.username}</AppText>
          {profile.bio ? <AppText muted style={{ textAlign: 'center' }}>{profile.bio}</AppText> : null}
          <AppText muted>Member since {formatDate(profile.createdAt)}</AppText>
        </View>

        {showFriendActions ? (
          <View style={{ gap: SPACING.sm }}>
            {relationship?.status === 'NONE' || relationship?.status === 'REJECTED' ? (
              <AppButton label="Add friend" loading={actionBusy} onPress={() => void runRelationshipAction('request')} />
            ) : null}
            {relationship?.status === 'OUTGOING_PENDING' ? (
              <AppButton label="Request sent · Cancel" variant="secondary" loading={actionBusy} onPress={() => void runRelationshipAction('cancel')} />
            ) : null}
            {relationship?.status === 'INCOMING_PENDING' ? (
              <View style={{ gap: SPACING.sm }}>
                <AppButton label="Accept friend request" loading={actionBusy} onPress={() => void runRelationshipAction('accept')} />
                <AppButton label="Decline request" variant="ghost" loading={actionBusy} onPress={() => void runRelationshipAction('reject')} />
              </View>
            ) : null}
            {relationship?.status === 'FRIENDS' ? (
              <AppButton label="Friends · Remove" variant="secondary" loading={actionBusy} onPress={confirmRemoveFriend} />
            ) : null}
          </View>
        ) : null}

        <View style={{ flexDirection: 'row', paddingVertical: SPACING.md, borderTopWidth: 1, borderBottomWidth: 1, borderColor: theme.colors.border }}>
          <Stat label="Reviews" value={profile.stats.reviews} />
          <Stat label="Ratings" value={profile.stats.ratings} />
          <Stat label="Watchlist" value={profile.stats.watchlist} />
          <Stat label="Watched" value={profile.stats.watched} />
        </View>

        <View style={{ gap: SPACING.md }}>
          <AppText variant="heading">Recent reviews</AppText>
          {reviews.length === 0 ? (
            <AppText muted>No reviews published yet.</AppText>
          ) : reviews.map(review => (
            <View key={review.id} style={{ padding: SPACING.md, borderRadius: RADII.md, backgroundColor: theme.colors.surface, gap: SPACING.xs }}>
              <AppText variant="body" style={{ fontWeight: '600' }}>{review.mediaItem.title}{review.mediaItem.year ? ` (${review.mediaItem.year})` : ''}</AppText>
              <AppText>{review.content}</AppText>
              <AppText muted>{formatDate(review.createdAt)} · {review._count.likes} likes</AppText>
            </View>
          ))}
        </View>

        <View style={{ gap: SPACING.md }}>
          <AppText variant="heading">Recent ratings</AppText>
          {ratings.length === 0 ? (
            <AppText muted>No ratings yet.</AppText>
          ) : ratings.map(rating => (
            <View key={rating.id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: SPACING.md, borderRadius: RADII.md, backgroundColor: theme.colors.surface }}>
              <View style={{ flex: 1, gap: 2 }}>
                <AppText>{rating.mediaItem.title}</AppText>
                <AppText muted>{rating.mediaItem.year ?? 'Year unavailable'} · {formatDate(rating.updatedAt)}</AppText>
              </View>
              <AppText variant="heading">{rating.value}</AppText>
            </View>
          ))}
        </View>
      </ScrollView>
    </Screen>
  );
}