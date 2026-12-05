
import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { ActivityIndicator, Pressable, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth, useClerk, useUser } from '@clerk/expo';

import { useMyTasteDna } from '@/hooks/useMyTasteDna';
import { TasteDnaArchetypeCard } from '@/components/TasteDnaArchetypeCard';
import { TasteDnaInsightsCard } from '@/components/TasteDnaInsightsCard';
import { TasteDnaGenreCard } from '@/components/TasteDnaGenreCard';
import { TasteDnaPrivacyCard } from '@/components/TasteDnaPrivacyCard';

import { AppButton } from '@/components/AppButton';
import { AppText } from '@/components/AppText';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { ProfileContent, type ProfilePresentationData } from '@/components/profile/ProfileContent';
import { RADII, SPACING } from '@/constants/layout';
import { ApiError, apiPost } from '@/services/apiClient';
import { getMyProfile, getUserProfile, getUserRatings, getUserReviews, updateMyProfile, type UserProfile } from '@/services/usersService';
import { useTheme } from '@/styles/ThemeProvider';

export function ProfileScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const { signOut } = useClerk();
  const { user } = useUser();

  // Taste DNA
  const tasteDna = useMyTasteDna();

  const [data, setData] = useState<ProfilePresentationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [error, setError] = useState<string | null>(null);

  const getTokenRef = useRef(getToken);
  const routerRef = useRef(router);
  const requestIdRef = useRef(0);
  const loadedUserRef = useRef<string | null>(null);

  getTokenRef.current = getToken;
  routerRef.current = router;

  const loadOwnProfile = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setError(null);

    try {
      const token = await getTokenRef.current();

      if (!token) {
        throw new ApiError('http', 'Your session expired. Please sign in again.', 401);
      }

      const ownProfile = await getMyProfile(token);

      if (requestIdRef.current !== requestId) return;

      const [profile, reviews, ratings] = await Promise.all([
        getUserProfile(ownProfile.username),
        getUserReviews(ownProfile.username),
        getUserRatings(ownProfile.username),
      ]);

      if (requestIdRef.current !== requestId) return;

      setData({ profile, reviews, ratings });
      setDisplayName(ownProfile.displayName);
      setUsername(ownProfile.username);
      setBio(ownProfile.bio ?? '');
    } catch (e) {
      if (requestIdRef.current !== requestId) return;

      if (e instanceof ApiError && e.status === 409) {
        routerRef.current.replace('/complete-profile');
        return;
      }

      setError(e instanceof Error ? e.message : 'Could not load your profile.');
    } finally {
      if (requestIdRef.current === requestId) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!isLoaded) return;

    if (!isSignedIn || !user?.id) {
      requestIdRef.current += 1;
      loadedUserRef.current = null;
      setData(null);
      setLoading(false);
      setEditing(false);
      setError(null);
      return;
    }

    if (loadedUserRef.current === user.id) return;

    loadedUserRef.current = user.id;
    void loadOwnProfile();
  }, [isLoaded, isSignedIn, user?.id, loadOwnProfile]);

  const handleAvatarChange = async () => {
    if (uploadingAvatar || !user) return;

    setError(null);

    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        setError('Allow photo library access to choose a profile picture.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
        base64: true,
        selectionLimit: 1,
      });

      if (result.canceled || !result.assets[0]) return;

      const asset = result.assets[0];
      const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

      if (!asset.mimeType || !allowedTypes.includes(asset.mimeType) || !asset.base64) {
        setError('Choose a JPG, PNG, or WebP image.');
        return;
      }

      if (asset.fileSize && asset.fileSize > 5 * 1024 * 1024) {
        setError('Choose an image smaller than 5 MB.');
        return;
      }

      setUploadingAvatar(true);

      await user.setProfileImage({
        file: `data:${asset.mimeType};base64,${asset.base64}`,
      });

      await user.reload();

      const token = await getTokenRef.current();

      if (!token) {
        throw new ApiError('http', 'Your session expired. Please sign in again.', 401);
      }

      const response = await apiPost(
        '/api/v1/auth/profile/avatar/sync',
        {},
        token,
      ) as { success: boolean; data: { profile: UserProfile } };

      const updated = response.data.profile;

      setData(current =>
        current
          ? { ...current, profile: { ...current.profile, ...updated } }
          : current,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not update your profile picture.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSave = async () => {
    if (saving) return;

    const cleanDisplayName = displayName.trim();
    const cleanUsername = username.trim().toLowerCase();
    const cleanBio = bio.trim();

    if (!cleanDisplayName || !cleanUsername) {
      setError('Display name and username are required.');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const token = await getTokenRef.current();

      if (!token) {
        throw new ApiError('http', 'Your session expired. Please sign in again.', 401);
      }

      const updated = await updateMyProfile(token, {
        displayName: cleanDisplayName,
        username: cleanUsername,
        bio: cleanBio || null,
      });

      const [profile, reviews, ratings] = await Promise.all([
        getUserProfile(updated.username),
        getUserReviews(updated.username),
        getUserRatings(updated.username),
      ]);

      setData({ profile, reviews, ratings });
      setDisplayName(updated.displayName);
      setUsername(updated.username);
      setBio(updated.bio ?? '');
      setEditing(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save your profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleCancelEdit = () => {
    setDisplayName(data?.profile.displayName ?? '');
    setUsername(data?.profile.username ?? '');
    setBio(data?.profile.bio ?? '');
    setEditing(false);
    setError(null);
  };

  const handleSignOut = async () => {
    if (signingOut) return;

    setSigningOut(true);
    setError(null);

    try {
      requestIdRef.current += 1;
      await signOut();
      setData(null);
      loadedUserRef.current = null;
      router.replace('/login');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not sign out.');
    } finally {
      setSigningOut(false);
    }
  };

  // Taste DNA section content
  const tasteDnaContent = (
    <View style={{ gap: SPACING.lg }}>
      {tasteDna.status === 'loading' ? (
        <View style={{ alignItems: 'center', padding: SPACING.xl, gap: SPACING.md }}>
          <ActivityIndicator size="small" color={theme.colors.accent} />
          <AppText muted>Analysing your cinematic preferences...</AppText>
        </View>
      ) : tasteDna.status === 'error' ? (
        <View style={{ padding: SPACING.md, gap: SPACING.md }}>
          <AppText color={theme.colors.danger}>
            {tasteDna.message}
          </AppText>
          <AppButton
            label="Retry Taste DNA"
            variant="secondary"
            onPress={tasteDna.retry}
          />
        </View>
      ) : tasteDna.status === 'unauthenticated' ? (
        <AppText muted>
          Sign in to discover your Taste DNA.
        </AppText>
      ) : (
        <>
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
        </>
      )}
    </View>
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

  if (!isSignedIn) {
    return (
      <Screen>
        <ScreenHeader title="Profile" />
        <View style={{ flex: 1, padding: SPACING.xl, gap: SPACING.lg, justifyContent: 'center' }}>
          <AppText variant="title">Your CineLogue identity starts here.</AppText>
          <AppText muted>Your profile, reviews and Taste DNA are tied to your account.</AppText>
          <AppButton label="Sign in" onPress={() => router.push('/login')} />
          <AppButton label="Create account" variant="ghost" onPress={() => router.push('/signup')} />
        </View>
      </Screen>
    );
  }

  if (!data) {
    return (
      <Screen>
        <ScreenHeader title="Profile" />
        <View style={{ flex: 1, padding: SPACING.xl, justifyContent: 'center', gap: SPACING.md }}>
          <AppText color={theme.colors.danger}>
            {error ?? 'Could not load your profile.'}
          </AppText>
          <AppButton label="Try again" onPress={() => void loadOwnProfile()} />
        </View>
      </Screen>
    );
  }

  return (
    <ProfileContent
      data={data}
      tasteDnaContent={tasteDnaContent}
      headerActions={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Change profile picture"
          accessibilityState={{ disabled: uploadingAvatar, busy: uploadingAvatar }}
          disabled={uploadingAvatar}
          onPress={() => void handleAvatarChange()}
          style={({ pressed }) => ({
            width: 42,
            height: 42,
            borderRadius: 21,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: theme.colors.surfaceElevated,
            borderWidth: 1,
            borderColor: theme.colors.border,
            opacity: pressed || uploadingAvatar ? 0.65 : 1,
          })}
        >
          {uploadingAvatar
            ? <ActivityIndicator size="small" color={theme.colors.accent} />
            : <Ionicons name="camera-outline" size={19} color={theme.colors.text} />}
        </Pressable>
      }
      ownerActions={
        <View style={{ gap: SPACING.md }}>
          {editing ? (
            <>
              <AppText muted>Display name</AppText>
              <TextInput
                value={displayName}
                onChangeText={setDisplayName}
                maxLength={40}
                placeholder="Your name"
                placeholderTextColor={theme.colors.textMuted}
                style={{
                  color: theme.colors.text,
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                  borderWidth: 1,
                  borderRadius: RADII.md,
                  padding: SPACING.md,
                }}
              />

              <AppText muted>Username</AppText>
              <TextInput
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={24}
                placeholder="username"
                placeholderTextColor={theme.colors.textMuted}
                style={{
                  color: theme.colors.text,
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                  borderWidth: 1,
                  borderRadius: RADII.md,
                  padding: SPACING.md,
                }}
              />

              <AppText muted>Bio</AppText>
              <TextInput
                value={bio}
                onChangeText={setBio}
                multiline
                maxLength={300}
                placeholder="A little about your taste in cinema"
                placeholderTextColor={theme.colors.textMuted}
                style={{
                  minHeight: 100,
                  textAlignVertical: 'top',
                  color: theme.colors.text,
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                  borderWidth: 1,
                  borderRadius: RADII.md,
                  padding: SPACING.md,
                }}
              />

              <AppButton
                label="Save changes"
                loading={saving}
                disabled={saving}
                onPress={() => void handleSave()}
              />
              <AppButton
                label="Cancel"
                variant="ghost"
                disabled={saving}
                onPress={handleCancelEdit}
              />
            </>
          ) : (
            <>
              <AppButton label="Edit profile" onPress={() => setEditing(true)} />
              <AppButton
                label="Preview public profile"
                variant="secondary"
                onPress={() =>
                  router.push({
                    pathname: '/user/[id]',
                    params: { id: data.profile.username },
                  })
                }
              />
              <AppButton label="Settings" variant="ghost" onPress={() => router.push('/settings')} />
              <AppButton
                label="Sign out"
                variant="ghost"
                loading={signingOut}
                disabled={signingOut}
                onPress={() => void handleSignOut()}
              />
            </>
          )}

          {error ? <AppText color={theme.colors.danger}>{error}</AppText> : null}
        </View>
      }
    />
  );
}
