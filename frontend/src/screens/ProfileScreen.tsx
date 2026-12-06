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

type IconName = React.ComponentProps<typeof Ionicons>['name'];

/* ------------------------------------------------------------------ */
/* Small presentational helpers (UI only — no business logic)          */
/* ------------------------------------------------------------------ */

function IconBadge({ name, size = 56 }: { name: IconName; size?: number }) {
  const { theme } = useTheme();
  return (
    <View
      style={{
        width: size * 1.5,
        height: size * 1.5,
        borderRadius: size,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: theme.colors.surfaceElevated,
        borderWidth: 1,
        borderColor: theme.colors.border,
      }}
    >
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.colors.accent,
        }}
      >
        <Ionicons name={name} size={size * 0.48} color="#fff" />
      </View>
    </View>
  );
}

function SectionHeader({
  icon,
  title,
  subtitle,
}: {
  icon: IconName;
  title: string;
  subtitle?: string;
}) {
  const { theme } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.md }}>
      <View
        style={{
          width: 38,
          height: 38,
          borderRadius: 12,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.colors.surfaceElevated,
          borderWidth: 1,
          borderColor: theme.colors.border,
        }}
      >
        <Ionicons name={icon} size={19} color={theme.colors.accent} />
      </View>
      <View style={{ flex: 1 }}>
        <AppText variant="title">{title}</AppText>
        {subtitle ? <AppText muted>{subtitle}</AppText> : null}
      </View>
    </View>
  );
}

function Card({ children, padded = true }: { children: React.ReactNode; padded?: boolean }) {
  const { theme } = useTheme();
  return (
    <View
      style={{
        backgroundColor: theme.colors.surface,
        borderRadius: RADII.md + 6,
        borderWidth: 1,
        borderColor: theme.colors.border,
        padding: padded ? SPACING.lg : 0,
        overflow: 'hidden',
      }}
    >
      {children}
    </View>
  );
}

function ActionRow({
  icon,
  label,
  hint,
  onPress,
  loading,
  disabled,
  danger,
  last,
}: {
  icon: IconName;
  label: string;
  hint?: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  danger?: boolean;
  last?: boolean;
}) {
  const { theme } = useTheme();
  const tint = danger ? theme.colors.danger : theme.colors.text;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: SPACING.md,
        paddingVertical: SPACING.md + 2,
        paddingHorizontal: SPACING.lg,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: theme.colors.border,
        backgroundColor: pressed ? theme.colors.surfaceElevated : 'transparent',
        opacity: disabled && !loading ? 0.5 : 1,
      })}
    >
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: 11,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.colors.surfaceElevated,
        }}
      >
        {loading ? (
          <ActivityIndicator size="small" color={tint} />
        ) : (
          <Ionicons name={icon} size={18} color={danger ? theme.colors.danger : theme.colors.accent} />
        )}
      </View>
      <View style={{ flex: 1 }}>
        {danger ? (
          <AppText color={theme.colors.danger}>{label}</AppText>
        ) : (
          <AppText>{label}</AppText>
        )}
        {hint ? <AppText muted>{hint}</AppText> : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color={theme.colors.textMuted} />
    </Pressable>
  );
}

function Field({
  label,
  icon,
  prefix,
  counter,
  multiline,
  ...inputProps
}: {
  label: string;
  icon: IconName;
  prefix?: string;
  counter?: string;
  multiline?: boolean;
} & React.ComponentProps<typeof TextInput>) {
  const { theme } = useTheme();
  const [focused, setFocused] = useState(false);

  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <AppText muted>{label}</AppText>
        {counter ? <AppText muted>{counter}</AppText> : null}
      </View>
      <View
        style={{
          flexDirection: 'row',
          alignItems: multiline ? 'flex-start' : 'center',
          gap: SPACING.sm,
          backgroundColor: theme.colors.surfaceElevated,
          borderColor: focused ? theme.colors.accent : theme.colors.border,
          borderWidth: focused ? 1.5 : 1,
          borderRadius: RADII.md,
          paddingHorizontal: SPACING.md,
          paddingVertical: multiline ? SPACING.md : 2,
        }}
      >
        <View style={{ paddingTop: multiline ? 2 : 0 }}>
          <Ionicons
            name={icon}
            size={18}
            color={focused ? theme.colors.accent : theme.colors.textMuted}
          />
        </View>
        {prefix ? (
          <View style={{ paddingTop: multiline ? 2 : 0 }}>
            <AppText muted>{prefix}</AppText>
          </View>
        ) : null}
        <TextInput
          {...inputProps}
          multiline={multiline}
          onFocus={e => {
            setFocused(true);
            inputProps.onFocus?.(e);
          }}
          onBlur={e => {
            setFocused(false);
            inputProps.onBlur?.(e);
          }}
          placeholderTextColor={theme.colors.textMuted}
          style={{
            flex: 1,
            color: theme.colors.text,
            paddingVertical: SPACING.md,
            minHeight: multiline ? 100 : undefined,
            textAlignVertical: multiline ? 'top' : 'center',
            paddingTop: multiline ? 0 : SPACING.md,
          }}
        />
      </View>
    </View>
  );
}

function ErrorBanner({ message }: { message: string }) {
  const { theme } = useTheme();
  return (
    <View
      accessibilityRole="alert"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: SPACING.md,
        padding: SPACING.md,
        borderRadius: RADII.md,
        borderWidth: 1,
        borderColor: theme.colors.danger,
        backgroundColor: theme.colors.surface,
      }}
    >
      <Ionicons name="alert-circle" size={20} color={theme.colors.danger} />
      <View style={{ flex: 1 }}>
        <AppText color={theme.colors.danger}>{message}</AppText>
      </View>
    </View>
  );
}

function FeatureRow({ icon, title, text }: { icon: IconName; title: string; text: string }) {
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
        <Ionicons name={icon} size={19} color={theme.colors.accent} />
      </View>
      <View style={{ flex: 1 }}>
        <AppText>{title}</AppText>
        <AppText muted>{text}</AppText>
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Screen                                                              */
/* ------------------------------------------------------------------ */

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

  /* ---------------------------- Taste DNA ---------------------------- */

  const tasteDnaContent = (
    <View style={{ gap: SPACING.lg }}>
      <SectionHeader
        icon="sparkles"
        title="Taste DNA"
        subtitle="What your watching says about you"
      />

      {tasteDna.status === 'loading' ? (
        <Card>
          <View style={{ alignItems: 'center', paddingVertical: SPACING.lg, gap: SPACING.md }}>
            <ActivityIndicator size="small" color={theme.colors.accent} />
            <AppText muted>Analysing your cinematic preferences...</AppText>
          </View>
        </Card>
      ) : tasteDna.status === 'error' ? (
        <Card>
          <View style={{ gap: SPACING.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.md }}>
              <Ionicons name="alert-circle" size={22} color={theme.colors.danger} />
              <View style={{ flex: 1 }}>
                <AppText color={theme.colors.danger}>{tasteDna.message}</AppText>
              </View>
            </View>
            <AppButton
              label="Retry Taste DNA"
              variant="secondary"
              onPress={tasteDna.retry}
            />
          </View>
        </Card>
      ) : tasteDna.status === 'unauthenticated' ? (
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.md }}>
            <Ionicons name="lock-closed-outline" size={20} color={theme.colors.textMuted} />
            <View style={{ flex: 1 }}>
              <AppText muted>Sign in to discover your Taste DNA.</AppText>
            </View>
          </View>
        </Card>
      ) : (
        <View style={{ gap: SPACING.lg }}>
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
    </View>
  );

  /* ------------------------------ States ----------------------------- */

  if (!isLoaded || loading) {
    return (
      <Screen>
        <ScreenHeader title="Profile" />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: SPACING.lg }}>
          <IconBadge name="film-outline" size={52} />
          <ActivityIndicator size="small" color={theme.colors.accent} />
          <AppText muted>Rolling your profile...</AppText>
        </View>
      </Screen>
    );
  }

  if (!isSignedIn) {
    return (
      <Screen>
        <ScreenHeader title="Profile" />
        <View
          style={{
            flex: 1,
            padding: SPACING.xl,
            gap: SPACING.xl,
            justifyContent: 'center',
          }}
        >
          <View style={{ alignItems: 'center', gap: SPACING.lg }}>
            <IconBadge name="person-outline" size={60} />
            <View style={{ alignItems: 'center', gap: SPACING.sm }}>
              <AppText variant="title">Your CineLogue identity starts here.</AppText>
              <AppText muted>
                Your profile, reviews and Taste DNA are tied to your account.
              </AppText>
            </View>
          </View>

          <Card>
            <View style={{ gap: SPACING.lg }}>
              <FeatureRow icon="star-outline" title="Rate & review" text="Keep a diary of everything you watch" />
              <FeatureRow icon="sparkles-outline" title="Taste DNA" text="Discover your cinematic personality" />
              <FeatureRow icon="people-outline" title="Share your taste" text="Build a profile other movie lovers can follow" />
            </View>
          </Card>

          <View style={{ gap: SPACING.md }}>
            <AppButton label="Sign in" onPress={() => router.push('/login')} />
            <AppButton label="Create account" variant="ghost" onPress={() => router.push('/signup')} />
          </View>
        </View>
      </Screen>
    );
  }

  if (!data) {
    return (
      <Screen>
        <ScreenHeader title="Profile" />
        <View
          style={{
            flex: 1,
            padding: SPACING.xl,
            justifyContent: 'center',
            alignItems: 'center',
            gap: SPACING.lg,
          }}
        >
          <IconBadge name="cloud-offline-outline" size={52} />
          <View style={{ alignSelf: 'stretch' }}>
            <ErrorBanner message={error ?? 'Could not load your profile.'} />
          </View>
          <View style={{ alignSelf: 'stretch' }}>
            <AppButton label="Try again" onPress={() => void loadOwnProfile()} />
          </View>
        </View>
      </Screen>
    );
  }

  /* ------------------------------ Profile ---------------------------- */

  const cameraButton = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Change profile picture"
      accessibilityState={{ disabled: uploadingAvatar, busy: uploadingAvatar }}
      disabled={uploadingAvatar}
      onPress={() => void handleAvatarChange()}
      hitSlop={8}
      style={({ pressed }) => ({
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: theme.colors.accent,
        borderWidth: 3,
        borderColor: theme.colors.surface,
        opacity: pressed || uploadingAvatar ? 0.7 : 1,
        shadowColor: '#000',
        shadowOpacity: 0.3,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 3 },
        elevation: 5,
      })}
    >
      {uploadingAvatar
        ? <ActivityIndicator size="small" color="#fff" />
        : <Ionicons name="camera" size={19} color="#fff" />}
    </Pressable>
  );

  const ownerActions = (
    <View style={{ gap: SPACING.lg }}>
      {editing ? (
        <>
          <SectionHeader
            icon="create-outline"
            title="Edit profile"
            subtitle="Update how other movie lovers see you"
          />

          <Card>
            <View style={{ gap: SPACING.lg }}>
              <Field
                label="Display name"
                icon="person-outline"
                value={displayName}
                onChangeText={setDisplayName}
                maxLength={40}
                placeholder="Your name"
                counter={`${displayName.length}/40`}
              />

              <Field
                label="Username"
                icon="at-outline"
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={24}
                placeholder="username"
                counter={`${username.length}/24`}
              />

              <Field
                label="Bio"
                icon="chatbubble-ellipses-outline"
                value={bio}
                onChangeText={setBio}
                multiline
                maxLength={300}
                placeholder="A little about your taste in cinema"
                counter={`${bio.length}/300`}
              />
            </View>
          </Card>

          <View style={{ gap: SPACING.md }}>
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
          </View>
        </>
      ) : (
        <>
          <AppButton label="Edit profile" onPress={() => setEditing(true)} />

          <Card padded={false}>
            <ActionRow
              icon="eye-outline"
              label="Preview public profile"
              hint="See what others see"
              onPress={() =>
                router.push({
                  pathname: '/user/[id]',
                  params: { id: data.profile.username },
                })
              }
            />
            <ActionRow
              icon="settings-outline"
              label="Settings"
              hint="Preferences and account"
              onPress={() => router.push('/settings')}
            />
            <ActionRow
              icon="log-out-outline"
              label="Sign out"
              danger
              loading={signingOut}
              disabled={signingOut}
              onPress={() => void handleSignOut()}
              last
            />
          </Card>
        </>
      )}

      {error ? <ErrorBanner message={error} /> : null}
    </View>
  );

  return (
    <ProfileContent
      data={data}
      tasteDnaContent={tasteDnaContent}
      headerActions={cameraButton}
      ownerActions={ownerActions}
    />
  );
}