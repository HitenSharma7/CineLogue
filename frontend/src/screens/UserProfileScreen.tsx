import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useAuth } from '@clerk/expo';

import { AppButton } from '@/components/AppButton';
import { AppText } from '@/components/AppText';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { StateView } from '@/components/StateView';
import { ProfileContent, type ProfilePresentationData } from '@/components/profile/ProfileContent';
import { RADII, SPACING } from '@/constants/layout';
import { ApiError } from '@/services/apiClient';
import { getMyProfile, getUserProfile, getUserRatings, getUserReviews } from '@/services/usersService';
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

type Relationship = { status: RelationshipStatus; requestId: string | null };
type IconName = React.ComponentProps<typeof Ionicons>['name'];

/* ------------------------------------------------------------------ */
/* Presentational helpers (UI only)                                    */
/* ------------------------------------------------------------------ */

function StatusHeader({ icon, title, text }: { icon: IconName; title: string; text: string }) {
  const { theme } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.md }}>
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: 13,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.colors.surfaceElevated,
          borderWidth: 1,
          borderColor: theme.colors.border,
        }}
      >
        <Ionicons name={icon} size={20} color={theme.colors.accent} />
      </View>
      <View style={{ flex: 1 }}>
        <AppText>{title}</AppText>
        <AppText muted>{text}</AppText>
      </View>
    </View>
  );
}

function ConnectionCard({ children }: { children: React.ReactNode }) {
  const { theme } = useTheme();
  return (
    <View
      style={{
        backgroundColor: theme.colors.surface,
        borderRadius: RADII.md + 6,
        borderWidth: 1,
        borderColor: theme.colors.border,
        padding: SPACING.lg,
        gap: SPACING.lg,
      }}
    >
      {children}
    </View>
  );
}

export function UserProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const username = Array.isArray(id) ? id[0] : id;
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const { theme } = useTheme();

  const [data, setData] = useState<ProfilePresentationData | null>(null);
  const [relationship, setRelationship] = useState<Relationship | null>(null);
  const [isOwnProfile, setIsOwnProfile] = useState(false);
  const [loading, setLoading] = useState(true);
  const [actionBusy, setActionBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getTokenRef = useRef(getToken);
  const isSignedInRef = useRef(isSignedIn);
  const requestIdRef = useRef(0);
  const inFlightRef = useRef<string | null>(null);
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
    const me = await getMyProfile(token);
    const own = me.id === userId;
    setIsOwnProfile(own);
    if (own) {
      setRelationship(null);
      return;
    }
    setRelationship(await getRelationship(token, userId));
  }, []);

  const loadProfile = useCallback(async () => {
    if (!username) {
      setError('This profile link is missing a username.');
      setLoading(false);
      return;
    }
    if (inFlightRef.current === username) return;

    const requestId = ++requestIdRef.current;
    inFlightRef.current = username;
    setLoading(true);
    setError(null);
    try {
      const [profile, reviews, ratings] = await Promise.all([
        getUserProfile(username),
        getUserReviews(username),
        getUserRatings(username),
      ]);
      if (requestIdRef.current !== requestId) return;
      setData({ profile, reviews, ratings });
      try {
        await loadRelationship(profile.id);
      } catch {
        if (requestIdRef.current === requestId) setRelationship(null);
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
    if (!isLoaded) return;
    // loadProfile deduplicates the same username. A new username increments
    // requestIdRef, so an older route response cannot overwrite the new one.
    // Avoid invalidating during Strict Mode's development effect replay.
    void loadProfile();
  }, [isLoaded, loadProfile]);

  const runRelationshipAction = async (action: 'request' | 'accept' | 'reject' | 'cancel' | 'remove') => {
    if (!data || actionBusy) return;
    setActionBusy(true);
    try {
      const token = await getTokenRef.current();
      if (!token) throw new ApiError('http', 'Sign in to connect with other members.', 401);
      const userId = data.profile.id;
      if (action === 'request') await sendFriendRequest(token, userId);
      if (action === 'accept' && relationship?.requestId) await acceptFriendRequest(token, relationship.requestId);
      if (action === 'reject' && relationship?.requestId) await rejectFriendRequest(token, relationship.requestId);
      if (action === 'cancel' && relationship?.requestId) await cancelFriendRequest(token, relationship.requestId);
      if (action === 'remove') await removeFriend(token, userId);
      await loadRelationship(userId);
    } catch (e) {
      Alert.alert('Could not update connection', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setActionBusy(false);
    }
  };

  const confirmRemoveFriend = () => Alert.alert(
    'Remove friend?',
    `You and ${data?.profile.displayName ?? 'this member'} will no longer be connected.`,
    [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => void runRelationshipAction('remove') },
    ],
  );

  if (!isLoaded || loading) {
    return (
      <Screen>
        <ScreenHeader title="Profile" />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: SPACING.lg }}>
          <View
            style={{
              width: 84,
              height: 84,
              borderRadius: 42,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: theme.colors.surfaceElevated,
              borderWidth: 1,
              borderColor: theme.colors.border,
            }}
          >
            <Ionicons name="film-outline" size={34} color={theme.colors.accent} />
          </View>
          <ActivityIndicator size="small" color={theme.colors.accent} />
          <AppText muted>Loading profile...</AppText>
        </View>
      </Screen>
    );
  }
  if (error || !data) {
    return <Screen><ScreenHeader title="Profile" /><StateView kind="error" title="Profile unavailable" message={error ?? 'This CineLogue member could not be found.'} onRetry={() => void loadProfile()} /></Screen>;
  }

  const showFriendActions = isSignedIn && !isOwnProfile && relationship !== null;
  const name = data.profile.displayName;

  const relationshipActions = showFriendActions ? (
    <ConnectionCard>
      {(relationship?.status === 'NONE' || relationship?.status === 'REJECTED') ? (
        <>
          <StatusHeader
            icon="person-add-outline"
            title={`Connect with ${name}`}
            text="Add them as a friend to follow each other's taste"
          />
          <AppButton label="Add friend" loading={actionBusy} onPress={() => void runRelationshipAction('request')} />
        </>
      ) : null}

      {relationship?.status === 'OUTGOING_PENDING' ? (
        <>
          <StatusHeader
            icon="paper-plane-outline"
            title="Request sent"
            text={`Waiting for ${name} to respond`}
          />
          <AppButton label="Request sent · Cancel" variant="secondary" loading={actionBusy} onPress={() => void runRelationshipAction('cancel')} />
        </>
      ) : null}

      {relationship?.status === 'INCOMING_PENDING' ? (
        <>
          <StatusHeader
            icon="mail-unread-outline"
            title={`${name} wants to be friends`}
            text="Accept to connect with them"
          />
          <View style={{ gap: SPACING.md }}>
            <AppButton label="Accept friend request" loading={actionBusy} onPress={() => void runRelationshipAction('accept')} />
            <AppButton label="Decline request" variant="ghost" loading={actionBusy} onPress={() => void runRelationshipAction('reject')} />
          </View>
        </>
      ) : null}

      {relationship?.status === 'FRIENDS' ? (
        <>
          <StatusHeader
            icon="people"
            title="You're friends"
            text={`You and ${name} are connected`}
          />
          <AppButton label="Friends · Remove" variant="secondary" loading={actionBusy} onPress={confirmRemoveFriend} />
        </>
      ) : null}
    </ConnectionCard>
  ) : null;

  return (
    <ProfileContent
      data={data}
      relationshipActions={relationshipActions}
    />
  );
}