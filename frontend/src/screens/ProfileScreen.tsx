import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Image, ScrollView, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { useAuth, useClerk, useUser } from "@clerk/expo";
import { AppButton } from "@/components/AppButton";
import { AppText } from "@/components/AppText";
import { Screen } from "@/components/Screen";
import { ScreenHeader } from "@/components/ScreenHeader";
import { SPACING, RADII } from "@/constants/layout";
import { ApiError } from "@/services/apiClient";
import { getMyProfile, updateMyProfile, type UserProfile } from "@/services/usersService";
import { useTheme } from "@/styles/ThemeProvider";

export function ProfileScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const { signOut } = useClerk();
  const { user } = useUser();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!isSignedIn) { setProfile(null); setLoading(false); return; }
    setLoading(true);
    try {
      const token = await getToken();
      if (!token) throw new ApiError("http", "Your session expired. Please sign in again.", 401);
      const result = await getMyProfile(token);
      setProfile(result);
      setDisplayName(result.displayName);
      setUsername(result.username);
      setBio(result.bio ?? "");
      setError(null);
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) { router.replace("/complete-profile"); return; }
      setError(e instanceof Error ? e.message : "Could not load your profile.");
    } finally { setLoading(false); }
  }, [getToken, isSignedIn, router]);

  useEffect(() => { if (isLoaded) void load(); }, [isLoaded, load]);

  const save = async () => {
    setSaving(true); setError(null);
    try {
      const token = await getToken();
      if (!token) throw new ApiError("http", "Your session expired. Please sign in again.", 401);
      const updated = await updateMyProfile(token, {
        displayName: displayName.trim(),
        username: username.trim().toLowerCase(),
        bio: bio.trim() || null,
      });
      setProfile(updated); setEditing(false);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save your profile."); }
    finally { setSaving(false); }
  };

  const handleSignOut = async () => {
    setSigningOut(true); setError(null);
    try { await signOut(); setProfile(null); router.replace("/login"); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not sign out."); }
    finally { setSigningOut(false); }
  };

  return (
    <Screen>
      <ScreenHeader title="Profile" />
      {!isLoaded || loading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}><ActivityIndicator color={theme.colors.accent} /></View>
      ) : !isSignedIn ? (
        <View style={{ flex: 1, padding: SPACING.xl, gap: SPACING.lg, justifyContent: "center" }}>
          <AppText variant="title">Your CineLogue identity starts here.</AppText>
          <AppText muted>Your profile, reviews and Taste DNA are tied to your account.</AppText>
          <AppButton label="Sign in" onPress={() => router.push("/login")} />
          <AppButton label="Create account" variant="ghost" onPress={() => router.push("/signup")} />
          <AppButton label="Settings" variant="ghost" onPress={() => router.push("/settings")} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: SPACING.xl, gap: SPACING.lg, paddingBottom: 48 }}>
          <View style={{ alignItems: "center", gap: SPACING.sm }}>
            {profile?.avatarUrl || user?.imageUrl ? (
              <Image source={{ uri: profile?.avatarUrl ?? user?.imageUrl }} style={{ width: 92, height: 92, borderRadius: 46 }} />
            ) : (
              <View style={{ width: 92, height: 92, borderRadius: 46, backgroundColor: theme.colors.surfaceElevated, alignItems: "center", justifyContent: "center" }}>
                <AppText variant="title">{(profile?.displayName ?? user?.fullName ?? "C").charAt(0).toUpperCase()}</AppText>
              </View>
            )}
            <AppText variant="title">{profile?.displayName ?? user?.fullName ?? "CineLogue member"}</AppText>
            {profile?.username ? <AppText muted>@{profile.username}</AppText> : null}
          </View>
          {editing ? (
            <View style={{ gap: SPACING.md }}>
              <AppText muted>Display name</AppText>
              <TextInput value={displayName} onChangeText={setDisplayName} maxLength={40} placeholder="Your name" placeholderTextColor={theme.colors.textMuted} style={{ color: theme.colors.text, backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderWidth: 1, borderRadius: RADII.md, padding: SPACING.md }} />
              <AppText muted>Username</AppText>
              <TextInput value={username} onChangeText={setUsername} autoCapitalize="none" autoCorrect={false} maxLength={24} placeholder="username" placeholderTextColor={theme.colors.textMuted} style={{ color: theme.colors.text, backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderWidth: 1, borderRadius: RADII.md, padding: SPACING.md }} />
              <AppText muted>Bio</AppText>
              <TextInput value={bio} onChangeText={setBio} multiline maxLength={300} placeholder="A little about your taste in cinema" placeholderTextColor={theme.colors.textMuted} style={{ minHeight: 100, textAlignVertical: "top", color: theme.colors.text, backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderWidth: 1, borderRadius: RADII.md, padding: SPACING.md }} />
              <AppButton label="Save changes" loading={saving} disabled={saving} onPress={save} />
              <AppButton label="Cancel" variant="ghost" onPress={() => { setEditing(false); setDisplayName(profile?.displayName ?? ""); setUsername(profile?.username ?? ""); setBio(profile?.bio ?? ""); }} />
            </View>
          ) : (
            <>
              {profile?.bio ? <AppText>{profile.bio}</AppText> : <AppText muted>Add a bio so people know what kind of films you love.</AppText>}
              <AppButton label="Edit profile" onPress={() => setEditing(true)} />
              <AppButton label="View public profile" variant="secondary" onPress={() => profile && router.push({ pathname: "/user/[id]", params: { id: profile.username } })} />
              <AppButton label="Settings" variant="ghost" onPress={() => router.push("/settings")} />
              <AppButton label="Sign out" variant="ghost" loading={signingOut} disabled={signingOut} onPress={handleSignOut} />
            </>
          )}
          {error ? <AppText color={theme.colors.danger}>{error}</AppText> : null}
        </ScrollView>
      )}
    </Screen>
  );
}
