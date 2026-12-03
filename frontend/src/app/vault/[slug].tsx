import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { AppText } from "@/components/AppText";
import { Screen } from "@/components/Screen";
import { apiGet } from "@/services/apiClient";
import { useTheme } from "@/styles/ThemeProvider";

interface VaultDetail {
  collection: { title: string; subtitle: string; curatorNote: string; titleCount: number };
  titles: Array<{ traktId: number; type: "movie" | "series"; status: "ready" | "unavailable"; data: Record<string, unknown> | null }>;
  pagination: { total: number; hasMore: boolean };
}

export default function VaultCollectionScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const { theme } = useTheme();
  const [detail, setDetail] = useState<VaultDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "movie" | "series">("all");

  useEffect(() => {
    let active = true;
    apiGet(`/api/v1/vault/collections/${encodeURIComponent(slug)}`, { query: { offset: 0, limit: 5 } })
      .then((raw) => {
        const response = raw as { success?: boolean; data?: VaultDetail };
        if (!response.success || !response.data) throw new Error("Collection unavailable.");
        if (active) setDetail(response.data);
      })
      .catch(() => { if (active) setDetail(null); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [slug]);

  const titles = (detail?.titles ?? []).filter((item) => filter === "all" || item.type === filter);

  return (
    <Screen edges={["top"]}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 48, gap: 18 }}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={{ alignSelf: "flex-start", paddingVertical: 8 }}>
          <AppText muted>‹  The Vault</AppText>
        </Pressable>
        {loading ? (
          <View style={{ padding: 48, alignItems: "center" }}><ActivityIndicator color={theme.colors.accent} /></View>
        ) : !detail ? (
          <View style={{ gap: 8 }}><AppText variant="heading">Collection unavailable</AppText><AppText muted>We couldn't load this collection right now.</AppText></View>
        ) : (
          <>
            <View style={{ gap: 8 }}>
              <AppText variant="caption" color={theme.colors.accent}>THE VAULT COLLECTION</AppText>
              <AppText variant="display">{detail.collection.title}</AppText>
              <AppText muted>{detail.collection.subtitle}</AppText>
              <AppText style={{ marginTop: 10 }}>{detail.collection.curatorNote}</AppText>
            </View>
            <View style={{ flexDirection: "row", gap: 10 }}>
              {(["all", "movie", "series"] as const).map((value) => (
                <Pressable key={value} onPress={() => setFilter(value)} style={{ paddingVertical: 9, paddingHorizontal: 15, borderRadius: 24, backgroundColor: filter === value ? theme.colors.accent : theme.colors.surface }}>
                  <AppText color={filter === value ? theme.colors.background : theme.colors.text} variant="caption">{value === "all" ? "All" : value === "movie" ? "Movies" : "Series"}</AppText>
                </Pressable>
              ))}
            </View>
            {titles.length === 0 ? (
              <View style={{ padding: 22, borderRadius: 18, backgroundColor: theme.colors.surface, gap: 8 }}>
                <AppText variant="heading">Curation in progress</AppText>
                <AppText muted>Our editors are selecting titles for this collection. No filler, only considered picks.</AppText>
              </View>
            ) : titles.map((item) => (
              <View key={item.traktId} style={{ padding: 16, borderRadius: 16, backgroundColor: theme.colors.surface, gap: 6 }}>
                <AppText variant="heading">{String(item.data?.title ?? "Title unavailable")}</AppText>
                <AppText muted>{item.type === "movie" ? "Movie" : "Series"} · {item.status === "ready" ? String(item.data?.year ?? "") : "Temporarily unavailable"}</AppText>
              </View>
            ))}
            <AppText muted variant="caption">Showing {titles.length} of {detail.collection.titleCount} selected titles</AppText>
          </>
        )}
      </ScrollView>
    </Screen>
  );
}
