import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { useRouter } from "expo-router";
import { useAuth, useUser } from "@clerk/expo";
import { AppButton } from "@/components/AppButton";
import { AppText } from "@/components/AppText";
import { Screen } from "@/components/Screen";
import { ScreenHeader } from "@/components/ScreenHeader";
import { SPACING } from "@/constants/layout";
import { ApiError, apiGet } from "@/services/apiClient";
import { useTheme } from "@/styles/ThemeProvider";

type Profile = {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  bio: string | null;
};
type ProfileResponse = { success: boolean; data: { profile: Profile | null } };

export function ProfileScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { isLoaded, isSignedIn, getToken, signOut } = useAuth();
  const { user } = useUser();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    let active = true;
    if (!isLoaded) return;
    if (!isSignedIn) {
      setProfile(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    (async () => {
      try {
        const token = await getToken();
        if (!token) throw new ApiError("http", "Your session expired. Please sign in again.", 401);
        const response = await apiGet("/api/v1/auth/me", { token }) as ProfileResponse;
        if (!active) return;
        if (!response.data.profile) {
          router.replace("/complete-profile");
          return;
        }
        setProfile(response.data.profile);
        setError(null);
      } catch (cause) {
        if (!active) return;
        if (cause instanceof ApiError && cause.status === 409) {
          router.replace("/complete-profile");
          return;
        }
        setError(cause instanceof Error ? cause.message : "Could not load your profile.");
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => { active = false; };
  }, [isLoaded, isSignedIn, getToken, router]);

  const handleSignOut = useCallback(async () => {
    setSigningOut(true);
    setError(null);
    try {
      await signOut();
      setProfile(null);
      router.replace("/login");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not sign out.");
    } finally {
      setSigningOut(false);
    }
  }, [router, signOut]);

  return (
    <Screen>
      <ScreenHeader title="Profile" />
      <View style={{ flex: 1, padding: SPACING.xl, gap: SPACING.lg }}>
        {!isLoaded || loading ? (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
            <ActivityIndicator color={theme.colors.accent} />
          </View>
        ) : !isSignedIn ? (
          <>
            <AppText variant="title">Your CineLogue identity starts here.</AppText>
            <AppText muted>Your profile, reviews and Taste DNA are tied to your account.</AppText>
            <AppButton label="Sign in" onPress={() => router.push("/login")} />
            <AppButton label="Create account" variant="ghost" onPress={() => router.push("/signup")} />
            <AppButton label="Settings" variant="ghost" onPress={() => router.push("/settings")} />
          </>
        ) : (
          <>
            <View style={{ gap: SPACING.xs }}>
              <AppText variant="title">{profile?.displayName ?? user?.fullName ?? "CineLogue member"}</AppText>
              {profile?.username ? <AppText muted>@{profile.username}</AppText> : null}
              {profile?.bio ? <AppText>{profile.bio}</AppText> : null}
            </View>
            {error ? <AppText color={theme.colors.danger}>{error}</AppText> : null}
            <AppButton label="Edit profile" variant="secondary" onPress={() => router.push("/complete-profile")} />
            <AppButton label="Settings" variant="ghost" onPress={() => router.push("/settings")} />
            <AppButton label="Sign out" variant="ghost" loading={signingOut} disabled={signingOut} onPress={handleSignOut} />
          </>
        )}
        {error && !isSignedIn ? <AppText color={theme.colors.danger}>{error}</AppText> : null}
      </View>
    </Screen>
  );
}
