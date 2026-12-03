import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";
import { useRouter } from "expo-router";
import { AppText } from "@/components/AppText";
import { Screen } from "@/components/Screen";
import { getVaultCollections, type VaultCollectionSummary } from "@/services/vaultService";
import { useTheme } from "@/styles/ThemeProvider";

const COLLECTION_ACCENTS = ["#A78BFA", "#D6A86A", "#8B9CF6", "#6EC5B8", "#D58AB8", "#C77D67", "#8CA7D8"];

export default function VaultScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const [collections, setCollections] = useState<VaultCollectionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getVaultCollections()
      .then((data) => {
        if (active) setCollections(data.collections);
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : "Couldn't load The Vault.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  return (
    <Screen edges={["top"]}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 18, paddingBottom: 48, gap: 20 }}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={{ alignSelf: "flex-start", paddingVertical: 8 }}>
          <AppText muted>‹  Back</AppText>
        </Pressable>

        <View style={{ gap: 8 }}>
          <AppText variant="caption" color={theme.colors.accent}>CINELOGUE ORIGINALS</AppText>
          <AppText variant="display">The Vault</AppText>
          <AppText muted>Curated worlds. Unforgettable stories. Selected by CineLogue.</AppText>
        </View>

        <View style={{ height: 1, backgroundColor: theme.colors.border }} />

        {loading ? (
          <View style={{ paddingVertical: 56, alignItems: "center" }}>
            <ActivityIndicator color={theme.colors.accent} />
            <AppText muted style={{ marginTop: 12 }}>Opening the Vault…</AppText>
          </View>
        ) : error ? (
          <View style={{ padding: 20, borderRadius: 18, backgroundColor: theme.colors.surface, gap: 10 }}>
            <AppText variant="heading">Couldn't open The Vault</AppText>
            <AppText muted>{error}</AppText>
            <Pressable onPress={() => {
              setLoading(true); setError(null);
              getVaultCollections().then((data) => setCollections(data.collections))
                .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Please try again."))
                .finally(() => setLoading(false));
            }}>
              <AppText color={theme.colors.accent}>Try again</AppText>
            </Pressable>
          </View>
        ) : (
          <View style={{ gap: 14 }}>
            {collections.map((item, index) => {
              const accent = COLLECTION_ACCENTS[index % COLLECTION_ACCENTS.length];
              return (
                <Pressable
                  key={item.id}
                  onPress={() => router.push({ pathname: "/vault/[slug]", params: { slug: item.slug } })}
                  style={({ pressed }) => ({
                    minHeight: 154,
                    borderRadius: 20,
                    padding: 20,
                    justifyContent: "space-between",
                    backgroundColor: theme.colors.surface,
                    borderWidth: 1,
                    borderColor: pressed ? accent : theme.colors.border,
                    opacity: pressed ? 0.88 : 1,
                  })}
                >
                  <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                    <AppText variant="caption" color={accent}>COLLECTION 0{index + 1}</AppText>
                    <AppText muted variant="caption">{item.titleCount} TITLES</AppText>
                  </View>
                  <View style={{ gap: 6, maxWidth: "92%" }}>
                    <AppText variant="heading">{item.title}</AppText>
                    <AppText muted>{item.subtitle}</AppText>
                  </View>
                  <AppText color={accent} variant="caption">EXPLORE COLLECTION  ↗</AppText>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}
