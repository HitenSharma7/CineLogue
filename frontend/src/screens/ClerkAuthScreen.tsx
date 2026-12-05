import React, { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "@clerk/expo";
import { useHostedAuth } from "@clerk/expo/hosted-auth";
import { AppButton } from "@/components/AppButton";
import { AppText } from "@/components/AppText";
import { Screen } from "@/components/Screen";
import { LogoMark, Wordmark } from "@/components/Logo";
import { SPACING } from "@/constants/layout";
import { useTheme } from "@/styles/ThemeProvider";

type Mode = "login" | "signup";

export function ClerkAuthScreen({ mode }: { mode: Mode }) {
  const router = useRouter();
  const { theme } = useTheme();
  const { isLoaded, isSignedIn } = useAuth();
  const { startHostedAuth } = useHostedAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isLoaded && isSignedIn) router.replace("/complete-profile");
  }, [isLoaded, isSignedIn, router]);

  const start = async () => {
    setBusy(true);
    setError(null);
    try {
      const result = await startHostedAuth({ mode: mode === "signup" ? "sign-up" : "sign-in" });
      if (!result?.createdSessionId) {
        setBusy(false);
        return;
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Authentication could not be started.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen edges={["top", "bottom"]} style={{ backgroundColor: theme.colors.background }}>
      <View style={{ flex: 1, justifyContent: "center", padding: SPACING.xl, gap: SPACING.xl, maxWidth: 480, width: "100%", alignSelf: "center" }}>
        <View style={{ alignItems: "center", gap: SPACING.sm }}>
          <LogoMark size={64} />
          <Wordmark size={26} />
          <AppText muted variant="caption" style={{ textAlign: "center" }}>Your watchlist. Your reviews. Your taste.</AppText>
        </View>
        <View style={{ gap: SPACING.md }}>
          <AppText variant="title" style={{ textAlign: "center" }}>{mode === "signup" ? "Create your CineLogue account" : "Welcome back"}</AppText>
          <AppText muted style={{ textAlign: "center" }}>
            {mode === "signup" ? "Create an account to save your discoveries and build your Taste DNA." : "Sign in to continue your CineLogue journey."}
          </AppText>
          {error ? <AppText color={theme.colors.danger} style={{ textAlign: "center" }}>{error}</AppText> : null}
          <AppButton label={mode === "signup" ? "Continue with Clerk" : "Sign in with Clerk"} loading={busy} disabled={!isLoaded || busy} onPress={start} />
          <AppButton label={mode === "signup" ? "Already have an account? Sign in" : "New to CineLogue? Create account"} variant="ghost" disabled={busy} onPress={() => router.replace(mode === "signup" ? "/login" : "/signup")} />
          <AppButton label="Continue as guest" variant="ghost" disabled={busy} onPress={() => router.replace("/(tabs)/home")} />
        </View>
        {!isLoaded ? <ActivityIndicator color={theme.colors.accent} /> : null}
      </View>
    </Screen>
  );
}
