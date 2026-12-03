import React, { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import { AppText } from "@/components/AppText";
import { getVaultCollections, type VaultCollectionSummary } from "@/services/vaultService";
import { useTheme } from "@/styles/ThemeProvider";

export function VaultHomeBanner() {
  const router = useRouter();
  const { theme } = useTheme();
  const [featured, setFeatured] = useState<VaultCollectionSummary | null>(null);

  useEffect(() => {
    let active = true;
    getVaultCollections()
      .then(({ featuredSlug, collections }) => {
        if (!active) return;
        const selected = collections.find((item) => item.slug === featuredSlug) ?? collections[0];
        setFeatured(selected ?? null);
      })
      .catch(() => {
        // Keep the home screen clean if the Vault endpoint is temporarily unavailable.
      });
    return () => { active = false; };
  }, []);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Explore The Vault"
      onPress={() => router.push("/vault")}
      style={({ pressed }) => ({
        width: "100%",
        minHeight: 148,
        borderRadius: 24,
        overflow: "hidden",
        padding: 20,
        justifyContent: "space-between",
        backgroundColor: theme.colors.surfaceElevated,
        borderWidth: 1,
        borderColor: theme.colors.accent + "66",
        opacity: pressed ? 0.9 : 1,
      })}
    >
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          width: 190,
          height: 190,
          borderRadius: 95,
          right: -55,
          top: -80,
          backgroundColor: theme.colors.accent + "20",
        }}
      />
      <View style={{ gap: 6 }}>
        <AppText variant="caption" color={theme.colors.accent}>CINELOGUE ORIGINALS  ·  EXCLUSIVE CURATION</AppText>
        <AppText variant="display">The Vault</AppText>
        <AppText muted numberOfLines={2}>
          {featured ? featured.title + " — " + featured.subtitle : "Seven handpicked worlds. Stories worth discovering."}
        </AppText>
      </View>
      <AppText variant="caption" color={theme.colors.accent}>ENTER THE VAULT  ↗</AppText>
    </Pressable>
  );
}
