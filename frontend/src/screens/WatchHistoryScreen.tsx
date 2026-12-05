import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Pressable, RefreshControl, View } from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "@clerk/expo";

import { AppText } from "@/components/AppText";
import { Screen } from "@/components/Screen";
import { ScreenHeader } from "@/components/ScreenHeader";
import { StateView } from "@/components/StateView";
import { MoviePoster } from "@/components/MoviePoster";
import { SPACING } from "@/constants/layout";
import { resolveImageUrl } from "@/services/imageService";
import { getWatchHistory, removeFromWatchHistory, type WatchHistoryItem } from "@/services/watchHistoryService";
import { useTheme } from "@/styles/ThemeProvider";
import { useResponsive } from "@/hooks/useResponsive";

type Filter = "all" | "movie" | "series";

export function WatchHistoryScreen() {
  const router = useRouter();
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const { theme } = useTheme();
  const responsive = useResponsive();
  const getTokenRef = useRef(getToken);
  getTokenRef.current = getToken;

  const [items, setItems] = useState<WatchHistoryItem[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const requestIdRef = useRef(0);
  const loadingMoreRef = useRef(false);

  const load = useCallback(async (nextPage = 1, refresh = false) => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      setItems([]);
      setTotal(0);
      setLoading(false);
      setError(null);
      return;
    }
    if (nextPage > 1 && loadingMoreRef.current) return;
    const requestId = ++requestIdRef.current;
    if (nextPage === 1) {
      loadingMoreRef.current = false;
      setLoadingMore(false);
      if (refresh) setRefreshing(true);
      else setLoading(true);
    } else {
      loadingMoreRef.current = true;
      setLoadingMore(true);
    }
    setError(null);
    try {
      const token = await getTokenRef.current();
      if (!token) throw new Error("Your session expired. Please sign in again.");
      const result = await getWatchHistory(token, nextPage, 20, filter === "all" ? undefined : filter);
      if (requestId !== requestIdRef.current) return;
      setItems(current => {
        if (nextPage === 1) return result.items;
        const seen = new Set(current.map(item => item.id));
        return [...current, ...result.items.filter(item => !seen.has(item.id))];
      });
      setPage(result.pagination.page);
      setPages(result.pagination.pages);
      setTotal(result.pagination.total);
    } catch (cause) {
      if (requestId === requestIdRef.current) setError(cause instanceof Error ? cause.message : "Could not load your watch history.");
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
      if (nextPage > 1) loadingMoreRef.current = false;
    }
  }, [filter, isLoaded, isSignedIn]);

  useEffect(() => {
    void load(1);
    return () => { requestIdRef.current += 1; };
  }, [load]);

  const removeItem = (item: WatchHistoryItem) => {
    Alert.alert("Remove from watch history?", item.mediaItem.title, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: async () => {
          setRemovingId(item.mediaItem.id);
          try {
            const token = await getTokenRef.current();
            if (!token) throw new Error("Your session expired. Please sign in again.");
            await removeFromWatchHistory(token, item.mediaItem.id);
            setItems(current => current.filter(entry => entry.mediaItem.id !== item.mediaItem.id));
            setTotal(value => Math.max(0, value - 1));
          } catch (cause) {
            Alert.alert("Couldn't remove title", cause instanceof Error ? cause.message : "Please try again.");
          } finally {
            setRemovingId(null);
          }
        },
      },
    ]);
  };

  if (!isLoaded || loading) {
    return (
      <Screen>
        <ScreenHeader title="Watch History" />
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: SPACING.md }}>
          <ActivityIndicator size="large" color={theme.colors.accent} />
          <AppText muted>Loading your viewing diary...</AppText>
        </View>
      </Screen>
    );
  }

  if (!isSignedIn) {
    return (
      <Screen>
        <ScreenHeader title="Watch History" />
        <StateView kind="pending" title="Your cinematic journey starts here" message="Sign in to see the movies and series you've rated, reviewed or marked as watched." actionLabel="Sign in" onAction={() => router.push("/login")} />
      </Screen>
    );
  }

  if (error && items.length === 0) {
    return (
      <Screen>
        <ScreenHeader title="Watch History" />
        <StateView kind="error" title="Couldn't load your watch history" message={error} onRetry={() => void load(1)} />
      </Screen>
    );
  }

  const columns = responsive.isTablet ? 4 : 2;
  const gap = SPACING.md;
  const posterWidth = responsive.posterWidth(columns, gap);

  return (
    <Screen>
      <ScreenHeader title="Watch History" />
      <FlatList
        data={items}
        keyExtractor={item => item.id}
        numColumns={columns}
        columnWrapperStyle={columns > 1 ? { gap } : undefined}
        contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 48, flexGrow: 1, gap: SPACING.md }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(1, true)} tintColor={theme.colors.accent} />}
        ListHeaderComponent={
          <View style={{ gap: SPACING.md, marginBottom: SPACING.md }}>
            <View style={{ gap: 5 }}>
              <AppText variant="title">Your cinematic journey.</AppText>
              <AppText muted>{total} {total === 1 ? "title" : "titles"} in your history</AppText>
              <AppText muted variant="caption">Ratings and reviews are automatically included.</AppText>
            </View>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {(["all", "movie", "series"] as const).map(value => {
                const selected = filter === value;
                const label = value === "all" ? "All" : value === "movie" ? "Movies" : "TV Shows";
                return (
                  <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => setFilter(value)}
                    style={{ paddingHorizontal: 14, paddingVertical: 9, borderRadius: 22, backgroundColor: selected ? theme.colors.accent : theme.colors.surface, borderWidth: 1, borderColor: selected ? theme.colors.accent : theme.colors.border }}>
                    <AppText color={selected ? theme.colors.accentText : theme.colors.text}>{label}</AppText>
                  </Pressable>
                );
              })}
            </View>
            {error ? <AppText color={theme.colors.danger}>{error}</AppText> : null}
          </View>
        }
        ListEmptyComponent={
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 64, gap: SPACING.md }}>
            <AppText variant="title">No watched titles. Yet.</AppText>
            <AppText muted style={{ textAlign: "center" }}>Rate or review a movie, or mark a title as watched to start your history.</AppText>
            <Pressable onPress={() => router.push("/(tabs)/discover")} style={{ padding: 12 }}>
              <AppText color={theme.colors.accent}>Discover movies & series</AppText>
            </Pressable>
          </View>
        }
        renderItem={({ item }) => {
          const media = item.mediaItem;
          const poster = resolveImageUrl(media.posterUrl);
          const external = media.externalIds.find(value => value.provider === "IMDB") ?? media.externalIds.find(value => value.provider === "TMDB");
          return (
            <View style={{ width: posterWidth, gap: SPACING.sm, marginBottom: SPACING.md }}>
              <View style={{ position: "relative" }}>
                <MoviePoster uri={poster} title={media.title} year={media.year} width={posterWidth}
                  onPress={() => {
                    if (!external) {
                      Alert.alert("Details unavailable", "This title has no supported provider ID.");
                      return;
                    }
                    router.push({ pathname: "/title/[id]", params: { id: external.externalId, type: media.mediaType === "MOVIE" ? "movie" : "series" } });
                  }} />
                <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${media.title} from watch history`} onPress={() => removeItem(item)} disabled={removingId === media.id}
                  style={{ position: "absolute", top: 8, right: 8, width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(0,0,0,0.82)", borderWidth: 1, borderColor: "rgba(255,255,255,0.2)" }}>
                  <AppText color="#FFFFFF">{removingId === media.id ? "…" : "×"}</AppText>
                </Pressable>
              </View>
              <AppText muted variant="caption">Watched {new Date(item.lastWatchedAt).toLocaleDateString()}</AppText>
              <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 4 }}>
                {item.rating !== null ? <AppText variant="caption" color={theme.colors.accent}>★ {item.rating.toFixed(1)}</AppText> : <AppText muted variant="caption">Watched</AppText>}
                {item.hasReview ? <AppText muted variant="caption">Review</AppText> : null}
              </View>
              {item.watchCount > 1 ? <AppText muted variant="caption">Watched {item.watchCount} times</AppText> : null}
            </View>
          );
        }}
        onEndReached={() => { if (!loadingMoreRef.current && !loading && page < pages) void load(page + 1); }}
        onEndReachedThreshold={0.4}
        ListFooterComponent={loadingMore ? <ActivityIndicator color={theme.colors.accent} style={{ padding: SPACING.lg }} /> : undefined}
      />
    </Screen>
  );
}
