import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, View, useWindowDimensions } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { MoviePoster } from "@/components/MoviePoster";
import { AppText } from "@/components/AppText";
import { Screen } from "@/components/Screen";
import { getVaultCollection, retryVaultTitle, type VaultCollectionPage, type VaultMediaType, type VaultTitleResult } from "@/services/vaultService";
import { detailsRouteParams } from "@/services/movieService";
import type { TitleSummary } from "@/type/movie";
import { useTheme } from "@/styles/ThemeProvider";

type Filter = "all" | VaultMediaType;

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function stringValue(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function posterUrl(data: Record<string, unknown>): string | null {
  const images = record(data.images);
  const poster = images.poster;
  if (typeof poster === "string") return poster;
  if (Array.isArray(poster)) return stringValue(poster[0]);
  if (poster && typeof poster === "object") {
    const image = record(poster);
    return stringValue(image.full) ?? stringValue(image.medium) ?? stringValue(image.url);
  }
  return stringValue(data.poster);
}

function toTitleSummary(item: VaultTitleResult): TitleSummary | null {
  if (!item.data) return null;
  const ids = record(item.data.ids);
  const tmdb = typeof ids.tmdb === "number" ? ids.tmdb : null;
  const imdb = stringValue(ids.imdb);
  const title = stringValue(item.data.title);
  if (!title) return null;
  return {
    ids: { imdb, tmdb, mdblist: null },
    title,
    year: typeof item.data.year === "number" ? item.data.year : null,
    type: item.type,
    poster: posterUrl(item.data),
    score: null,
  };
}

export default function VaultCollectionScreen() {
  const params = useLocalSearchParams<{ slug: string }>();
  const slug = Array.isArray(params.slug) ? params.slug[0] : params.slug;
  const router = useRouter();
  const { theme } = useTheme();
  const { width: windowWidth } = useWindowDimensions();
  const [detail, setDetail] = useState<VaultCollectionPage | null>(null);
  const [titles, setTitles] = useState<VaultTitleResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [retrying, setRetrying] = useState<number[]>([]);
  const [retryErrors, setRetryErrors] = useState<Record<number, string>>({});

  const mediaType = filter === "all" ? undefined : filter;
  const posterWidth = Math.min(210, Math.max(132, (Math.min(windowWidth, 900) - 56) / 2));

  const loadFirstPage = useCallback(async (signal?: AbortSignal) => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    setTitles([]);
    try {
      const page = await getVaultCollection(slug, { type: mediaType, offset: 0, limit: 5, signal });
      if (signal?.aborted) return;
      setDetail(page);
      setTitles(page.titles);
    } catch (reason) {
      if (signal?.aborted) return;
      setDetail(null);
      setError(reason instanceof Error ? reason.message : "Couldn't load this collection.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [slug, mediaType]);

  useEffect(() => {
    const controller = new AbortController();
    void loadFirstPage(controller.signal);
    return () => controller.abort();
  }, [loadFirstPage]);

  const loadMore = useCallback(async () => {
    if (!slug || !detail || !detail.pagination.hasMore || loadingMore) return;
    setLoadingMore(true);
    try {
      const page = await getVaultCollection(slug, {
        type: mediaType,
        offset: titles.length,
        limit: 10,
      });
      setTitles((current) => {
        const seen = new Set(current.map((item) => `${item.type}:${item.traktId}`));
        return [...current, ...page.titles.filter((item) => !seen.has(`${item.type}:${item.traktId}`))];
      });
      setDetail(page);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Couldn't load more titles.");
    } finally {
      setLoadingMore(false);
    }
  }, [slug, detail, loadingMore, mediaType, titles.length]);

  const retryTitle = useCallback(async (item: VaultTitleResult) => {
    const key = item.traktId;
    setRetrying((current) => [...current, key]);
    setRetryErrors((current) => ({ ...current, [key]: "" }));
    try {
      const result = await retryVaultTitle(slug, item.traktId, item.type);
      setTitles((current) => current.map((entry) =>
        entry.traktId === result.traktId && entry.type === result.type ? result : entry,
      ));
    } catch (reason) {
      setRetryErrors((current) => ({
        ...current,
        [key]: reason instanceof Error ? reason.message : "Retry failed. Try again.",
      }));
    } finally {
      setRetrying((current) => current.filter((id) => id !== key));
    }
  }, [slug]);

  const openTitle = useCallback((item: VaultTitleResult) => {
    const summary = toTitleSummary(item);
    if (!summary) return;
    const route = detailsRouteParams(summary, item.type);
    if (!route) return;
    router.push({ pathname: "/title/[id]", params: { id: route.id, ...(route.type ? { type: route.type } : {}) } });
  }, [router]);

  const featured = useMemo(() => titles.find((item) => item.featured && item.status === "ready"), [titles]);
  const rest = useMemo(() => titles.filter((item) => item !== featured), [titles, featured]);

  const renderTitle = (item: VaultTitleResult) => {
    const summary = toTitleSummary(item);
    const unavailable = item.status === "unavailable" || !summary;
    return (
      <View key={`${item.type}:${item.traktId}`} style={{ width: posterWidth, gap: 7 }}>
        {summary ? (
          <MoviePoster
            uri={summary.poster}
            title={summary.title}
            year={summary.year}
            width={posterWidth}
            onPress={() => openTitle(item)}
          />
        ) : (
          <View style={{ width: posterWidth, height: posterWidth * 1.5, borderRadius: 14, backgroundColor: theme.colors.surface, alignItems: "center", justifyContent: "center", padding: 12 }}>
            <AppText variant="caption" muted>Title temporarily unavailable</AppText>
          </View>
        )}
        {unavailable ? (
          <View style={{ gap: 4 }}>
            <Pressable disabled={retrying.includes(item.traktId)} onPress={() => void retryTitle(item)}>
              <AppText variant="caption" color={theme.colors.accent}>
                {retrying.includes(item.traktId) ? "Retrying…" : "↻ Retry title"}
              </AppText>
            </Pressable>
            {retryErrors[item.traktId] ? <AppText variant="caption" color={theme.colors.textMuted}>{retryErrors[item.traktId]}</AppText> : null}
          </View>
        ) : null}
      </View>
    );
  };

  const readyTitles = titles.filter((item) => item.status === "ready").length;

  return (
    <Screen edges={["top"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 52, gap: 20, alignItems: "center" }}
      >
        <View style={{ width: "100%", maxWidth: 860, gap: 20 }}>
          <Pressable onPress={() => router.back()} hitSlop={12} style={{ alignSelf: "flex-start", paddingVertical: 8 }}>
            <AppText muted>‹  The Vault</AppText>
          </Pressable>

          {loading ? (
            <View style={{ paddingVertical: 70, alignItems: "center", gap: 12 }}>
              <ActivityIndicator color={theme.colors.accent} size="large" />
              <AppText muted>Curating your experience…</AppText>
            </View>
          ) : error && !detail ? (
            <View style={{ padding: 22, borderRadius: 18, backgroundColor: theme.colors.surface, gap: 12 }}>
              <AppText variant="heading">Collection unavailable</AppText>
              <AppText muted>{error}</AppText>
              <Pressable onPress={() => void loadFirstPage()}><AppText color={theme.colors.accent}>Try again</AppText></Pressable>
            </View>
          ) : detail ? (
            <>
              <View style={{ gap: 9 }}>
                <AppText variant="caption" color={theme.colors.accent}>CINELOGUE ORIGINALS  ·  THE VAULT</AppText>
                <AppText variant="display">{detail.collection.title}</AppText>
                <AppText muted>{detail.collection.subtitle}</AppText>
                <View style={{ height: 1, backgroundColor: theme.colors.border, marginVertical: 8 }} />
                <AppText style={{ lineHeight: 23 }}>{detail.collection.curatorNote}</AppText>
                <AppText variant="caption" muted>{detail.pagination.total} CURATED TITLES</AppText>
              </View>

              {featured ? (
                <View style={{ borderRadius: 20, padding: 16, backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.accent + "66", gap: 12 }}>
                  <AppText variant="caption" color={theme.colors.accent}>EDITOR'S FEATURE</AppText>
                  {renderTitle(featured)}
                </View>
              ) : null}

              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 9 }}>
                {(["all", "movie", "series"] as const).map((value) => {
                  const selected = filter === value;
                  return (
                    <Pressable key={value} onPress={() => setFilter(value)} style={{ paddingVertical: 10, paddingHorizontal: 16, borderRadius: 24, backgroundColor: selected ? theme.colors.accent : theme.colors.surface, borderWidth: 1, borderColor: selected ? theme.colors.accent : theme.colors.border }}>
                      <AppText variant="caption" color={selected ? theme.colors.background : theme.colors.text}>
                        {value === "all" ? "All titles" : value === "movie" ? "Movies" : "Series"}
                      </AppText>
                    </Pressable>
                  );
                })}
              </View>

              {titles.length === 0 ? (
                <View style={{ padding: 24, borderRadius: 18, backgroundColor: theme.colors.surface, gap: 8 }}>
                  <AppText variant="heading">Curation in progress</AppText>
                  <AppText muted>Our editors are selecting titles for this collection. No filler, only considered picks.</AppText>
                </View>
              ) : (
                <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 22 }}>
                  {rest.map(renderTitle)}
                </View>
              )}

              {error && detail ? <AppText muted>{error}</AppText> : null}
              {detail.pagination.hasMore ? (
                <Pressable
                  disabled={loadingMore}
                  onPress={() => void loadMore()}
                  style={{ minHeight: 48, borderRadius: 24, borderWidth: 1, borderColor: theme.colors.accent, alignItems: "center", justifyContent: "center" }}
                >
                  {loadingMore ? <ActivityIndicator color={theme.colors.accent} /> : <AppText color={theme.colors.accent}>Load 10 more titles</AppText>}
                </Pressable>
              ) : null}
              <AppText muted variant="caption">Showing {readyTitles} available titles · {titles.length} loaded</AppText>
            </>
          ) : null}
        </View>
      </ScrollView>
    </Screen>
  );
}
