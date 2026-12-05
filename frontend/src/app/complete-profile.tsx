import React, { useEffect, useState } from "react";
import { ActivityIndicator, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { useAuth, useUser } from "@clerk/expo";
import { AppButton } from "@/components/AppButton";
import { AppText } from "@/components/AppText";
import { Screen } from "@/components/Screen";
import { SPACING } from "@/constants/layout";
import { apiGet, apiPost, ApiError } from "@/services/apiClient";
import { useTheme } from "@/styles/ThemeProvider";

type Profile = { id: string; username: string; displayName: string };
type Envelope = { success: boolean; data: { profile: Profile | null } };

export default function CompleteProfileScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const { user } = useUser();
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setDisplayName(user.fullName ?? user.firstName ?? "");
      setUsername((user.username ?? user.firstName ?? "").toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 20));
    }
  }, [user]);

  useEffect(() => {
    let alive = true;
    if (!isLoaded) return;
    if (!isSignedIn) {
      router.replace("/login");
      return;
    }
    (async () => {
      try {
        const token = await getToken();
        if (!token) throw new Error("Your session token is unavailable. Sign in again.");
        const response = await apiGet("/api/v1/auth/me", { token }) as Envelope;
        if (response.data.profile && alive) router.replace("/(tabs)/home");
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) {
          if (alive) setError("Your session expired. Please sign in again.");
        } else if (!(e instanceof ApiError && e.status === 404)) {
          // A null profile is expected for a first-time user.
          if (e instanceof ApiError && e.status === 409) {
            if (alive) setError("Your profile needs to be completed.");
          } else if (alive) setError(e instanceof Error ? e.message : "Could not load your profile.");
        }
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [isLoaded, isSignedIn, getToken, router]);

  const submit = async () => {
    const cleanUsername = username.trim();
    const cleanName = displayName.trim();
    if (!/^[a-zA-Z0-9_]{3,24}$/.test(cleanUsername)) {
      setError("Username must be 3–24 characters: letters, numbers, underscores.");
      return;
    }
    if (cleanName.length < 2 || cleanName.length > 40) {
      setError("Display name must be between 2 and 40 characters.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) throw new Error("Your session token is unavailable. Sign in again.");
      await apiPost("/api/v1/auth/profile", {
        username: cleanUsername,
        displayName: cleanName,
        avatarUrl: user?.imageUrl ?? null,
      }, token);
      router.replace("/(tabs)/home");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save your profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen edges={["top", "bottom"]} style={{ backgroundColor: theme.colors.background }}>
      <View style={{ flex: 1, justifyContent: "center", padding: SPACING.xl, gap: SPACING.lg, maxWidth: 480, width: "100%", alignSelf: "center" }}>
        <AppText variant="title">Set up your profile</AppText>
        <AppText muted>Choose a username so friends can find you on CineLogue.</AppText>
        {loading ? <ActivityIndicator color={theme.colors.accent} /> : <>
          <View style={{ gap: SPACING.xs }}>
            <AppText>Display name</AppText>
            <TextInput value={displayName} onChangeText={setDisplayName} maxLength={40} placeholder="Your name" placeholderTextColor={theme.colors.textMuted} autoCapitalize="words" style={{ color: theme.colors.text, borderColor: theme.colors.border, borderWidth: 1, borderRadius: 12, padding: 14 }} />
          </View>
          <View style={{ gap: SPACING.xs }}>
            <AppText>Username</AppText>
            <TextInput value={username} onChangeText={setUsername} maxLength={24} autoCapitalize="none" autoCorrect={false} placeholder="your_username" placeholderTextColor={theme.colors.textMuted} style={{ color: theme.colors.text, borderColor: theme.colors.border, borderWidth: 1, borderRadius: 12, padding: 14 }} />
          </View>
          {error ? <AppText color={theme.colors.danger}>{error}</AppText> : null}
          <AppButton label="Save profile" loading={saving} disabled={saving} onPress={submit} />
        </>}
      </View>
    </Screen>
  );
}
