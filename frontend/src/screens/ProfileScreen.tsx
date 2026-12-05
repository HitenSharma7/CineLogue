
import React, { useEffect, useRef, useState } from "react";
import * as ImagePicker from "expo-image-picker";
import {
  ActivityIndicator,
  Image,
  ScrollView,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { useAuth, useClerk, useUser } from "@clerk/expo";

import { AppButton } from "@/components/AppButton";
import { AppText } from "@/components/AppText";
import { Screen } from "@/components/Screen";
import { ScreenHeader } from "@/components/ScreenHeader";

import { SPACING, RADII } from "@/constants/layout";
import { ApiError, apiPost } from "@/services/apiClient";
import {
  getMyProfile,
  updateMyProfile,
  type UserProfile,
} from "@/services/usersService";

import { useTheme } from "@/styles/ThemeProvider";

export function ProfileScreen() {
  const router = useRouter();
  const { theme } = useTheme();

  const { isLoaded, isSignedIn, getToken } = useAuth();
  const { signOut } = useClerk();
  const { user } = useUser();

  // --------------------------------------------------
  // STATE
  // --------------------------------------------------

  const [profile, setProfile] = useState<UserProfile | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [editing, setEditing] = useState(false);

  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");

  const [error, setError] = useState<string | null>(null);

  // --------------------------------------------------
  // REFS
  // --------------------------------------------------

  const getTokenRef = useRef(getToken);
  const routerRef = useRef(router);
  const requestedUserRef = useRef<string | null>(null);
  const requestIdRef = useRef(0);

  // Keep the latest Clerk function without making the
  // profile-loading effect depend on its reference.
  getTokenRef.current = getToken;
  routerRef.current = router;

  // --------------------------------------------------
  // DEBUG: PROFILE SCREEN LIFECYCLE
  // --------------------------------------------------

  useEffect(() => {
    console.log("[Profile] MOUNT");

    return () => {
      console.log("[Profile] UNMOUNT");
    };
  }, []);

  // --------------------------------------------------
  // LOAD PROFILE
  // --------------------------------------------------

  useEffect(() => {
    console.log("[Profile] LOAD EFFECT", {
      isLoaded,
      isSignedIn,
      userId: user?.id,
    });

    if (!isLoaded) return;

    // User signed out.
    if (!isSignedIn || !user?.id) {
      requestIdRef.current += 1;
      requestedUserRef.current = null;

      setProfile(null);
      setLoading(false);
      setEditing(false);
      setError(null);

      return;
    }

    const currentUserId = user.id;

    // Prevent repeated requests for the same user.
    if (requestedUserRef.current === currentUserId) {
      return;
    }

    requestedUserRef.current = currentUserId;

    const currentRequestId = ++requestIdRef.current;

    const loadProfile = async () => {
      setLoading(true);
      setError(null);

      try {
        const token = await getTokenRef.current();

        if (!token) {
          throw new ApiError(
            "http",
            "Your session expired. Please sign in again.",
            401
          );
        }

        console.log("[Profile] API REQUEST START");
        const result = await getMyProfile(token);
        console.log("[Profile] API REQUEST SUCCESS", {
          username: result.username,
        });

        // Ignore outdated responses.
        if (requestIdRef.current !== currentRequestId) {
          return;
        }

        setProfile(result);
        setDisplayName(result.displayName);
        setUsername(result.username);
        setBio(result.bio ?? "");
      } catch (e) {
        console.log("[Profile] API REQUEST FAILED", e);

        if (requestIdRef.current !== currentRequestId) {
          return;
        }

        if (e instanceof ApiError && e.status === 409) {
          routerRef.current.replace("/complete-profile");
          return;
        }

        setError(
          e instanceof Error
            ? e.message
            : "Could not load your profile."
        );
      } finally {
        console.log("[Profile] API REQUEST FINISHED");

        if (requestIdRef.current === currentRequestId) {
          setLoading(false);
        }
      }
    };

    void loadProfile();
  }, [isLoaded, isSignedIn, user?.id]);

  // --------------------------------------------------
  // AVATAR UPLOAD
  // --------------------------------------------------

  const handleAvatarChange = async () => {
    if (uploadingAvatar || !user) return;
    setError(null);

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError("Allow photo library access to choose a profile picture.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
      base64: true,
      selectionLimit: 1,
    });
    if (result.canceled || !result.assets[0]) return;

    const asset = result.assets[0];
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!asset.mimeType || !allowedTypes.includes(asset.mimeType) || !asset.base64) {
      setError("Choose a JPG, PNG, or WebP image.");
      return;
    }
    if (asset.fileSize && asset.fileSize > 5 * 1024 * 1024) {
      setError("Choose an image smaller than 5 MB.");
      return;
    }

    setUploadingAvatar(true);
    try {
      // Upload directly to Clerk; raw image bytes never pass through our API.
      const imageDataUri = "data:" + asset.mimeType + ";base64," + asset.base64;
      await user.setProfileImage({ file: imageDataUri });
      await user.reload();
      const token = await getTokenRef.current();
      if (!token) throw new ApiError("http", "Your session expired. Please sign in again.", 401);
      const response = await apiPost("/api/v1/auth/profile/avatar/sync", {}, token) as { success: boolean; data: { profile: UserProfile } };
      const updated = response.data.profile;
      setProfile(updated);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update your profile picture.");
    } finally {
      setUploadingAvatar(false);
    }
  };

  // --------------------------------------------------
  // SAVE PROFILE
  // --------------------------------------------------

  const handleSave = async () => {
    if (saving) return;

    const cleanDisplayName = displayName.trim();
    const cleanUsername = username.trim().toLowerCase();
    const cleanBio = bio.trim();

    if (!cleanDisplayName || !cleanUsername) {
      setError("Display name and username are required.");
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const token = await getTokenRef.current();

      if (!token) {
        throw new ApiError(
          "http",
          "Your session expired. Please sign in again.",
          401
        );
      }

      const updated = await updateMyProfile(token, {
        displayName: cleanDisplayName,
        username: cleanUsername,
        bio: cleanBio || null,
      });

      setProfile(updated);
      setDisplayName(updated.displayName);
      setUsername(updated.username);
      setBio(updated.bio ?? "");
      setEditing(false);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Could not save your profile."
      );
    } finally {
      setSaving(false);
    }
  };

  // --------------------------------------------------
  // CANCEL EDITING
  // --------------------------------------------------

  const handleCancelEdit = () => {
    setDisplayName(profile?.displayName ?? "");
    setUsername(profile?.username ?? "");
    setBio(profile?.bio ?? "");
    setEditing(false);
    setError(null);
  };

  // --------------------------------------------------
  // SIGN OUT
  // --------------------------------------------------

  const handleSignOut = async () => {
    if (signingOut) return;

    setSigningOut(true);
    setError(null);

    try {
      await signOut();

      setProfile(null);
      requestedUserRef.current = null;

      router.replace("/login");
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Could not sign out."
      );
    } finally {
      setSigningOut(false);
    }
  };

  // --------------------------------------------------
  // LOADING STATE
  // --------------------------------------------------

  if (!isLoaded) {
    return (
      <Screen>
        <ScreenHeader title="Profile" />
        <View
          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <ActivityIndicator
            size="large"
            color={theme.colors.accent}
          />
        </View>
      </Screen>
    );
  }

  // --------------------------------------------------
  // SIGNED OUT STATE
  // --------------------------------------------------

  if (!isSignedIn) {
    return (
      <Screen>
        <ScreenHeader title="Profile" />

        <View
          style={{
            flex: 1,
            padding: SPACING.xl,
            gap: SPACING.lg,
            justifyContent: "center",
          }}
        >
          <AppText variant="title">
            Your CineLogue identity starts here.
          </AppText>

          <AppText muted>
            Your profile, reviews and Taste DNA are tied to your account.
          </AppText>

          <AppButton
            label="Sign in"
            onPress={() => router.push("/login")}
          />

          <AppButton
            label="Create account"
            variant="ghost"
            onPress={() => router.push("/signup")}
          />

          <AppButton
            label="Settings"
            variant="ghost"
            onPress={() => router.push("/settings")}
          />
        </View>
      </Screen>
    );
  }

  // --------------------------------------------------
  // PROFILE SCREEN
  // --------------------------------------------------

  const avatarUrl = profile?.avatarUrl ?? user?.imageUrl;

  const profileName =
    profile?.displayName ??
    user?.fullName ??
    "CineLogue member";

  return (
    <Screen>
      <ScreenHeader title="Profile" />

      <ScrollView
        contentContainerStyle={{
          padding: SPACING.xl,
          gap: SPACING.lg,
          paddingBottom: 48,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <View
            style={{
              flex: 1,
              minHeight: 260,
              alignItems: "center",
              justifyContent: "center",
              gap: SPACING.md,
            }}
          >
            <ActivityIndicator
              size="large"
              color={theme.colors.accent}
            />
            <AppText muted>Loading your profile...</AppText>
          </View>
        ) : (
          <>
        {/* PROFILE HEADER */}

        <View
          style={{
            alignItems: "center",
            gap: SPACING.sm,
          }}
        >
          {avatarUrl ? (
            <Image
              source={{ uri: avatarUrl }}
              style={{
                width: 92,
                height: 92,
                borderRadius: 46,
              }}
            />
          ) : (
            <View
              style={{
                width: 92,
                height: 92,
                borderRadius: 46,
                backgroundColor: theme.colors.surfaceElevated,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <AppText variant="title">
                {profileName.charAt(0).toUpperCase()}
              </AppText>
            </View>
          )}

          <AppButton
            label="Change profile picture"
            variant="secondary"
            loading={uploadingAvatar}
            disabled={uploadingAvatar}
            onPress={handleAvatarChange}
          />

          <AppText variant="title">
            {profileName}
          </AppText>

          {profile?.username ? (
            <AppText muted>
              @{profile.username}
            </AppText>
          ) : null}
        </View>

        {/* EDIT PROFILE */}

        {editing ? (
          <View style={{ gap: SPACING.md }}>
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
                textAlignVertical: "top",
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
              onPress={handleSave}
            />

            <AppButton
              label="Cancel"
              variant="ghost"
              disabled={saving}
              onPress={handleCancelEdit}
            />
          </View>
        ) : (
          <>
            {/* BIO */}
            
            {profile?.bio ? (
              <AppText>{profile.bio}</AppText>
              
            ) : (
              <AppText muted>
                Add a bio so people know what kind of films you love.
              </AppText>
            )}

            {/* ACTIONS */}

            <AppButton
              label="Edit profile"
              onPress={() => setEditing(true)}
            />

            <AppButton
              label="View public profile"
              variant="secondary"
              disabled={!profile?.username}
              onPress={() => {
                if (!profile?.username) return;

                router.push({
                  pathname: "/user/[id]",
                  params: { id: profile.username },
                });
              }}
            />

            <AppButton
              label="Watch history"
              variant="secondary"
              onPress={() => router.push("/watch-history")}
            />

            <AppButton
              label="Settings"
              variant="ghost"
              onPress={() => router.push("/settings")}
            />

            <AppButton
              label="Sign out"
              variant="ghost"
              loading={signingOut}
              disabled={signingOut}
              onPress={handleSignOut}
            />
          </>
        )}
                
        {/* ERROR */}

        {error ? (
          <AppText color={theme.colors.danger}>
            {error}
          </AppText>
        ) : null}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}
