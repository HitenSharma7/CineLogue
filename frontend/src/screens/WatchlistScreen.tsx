import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Pressable, RefreshControl, View } from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "@clerk/expo";

import { AppButton } from "@/components/AppButton";
import { AppText } from "@/components/AppText";
import { Screen } from "@/components/Screen";
import { ScreenHeader } from "@/components/ScreenHeader";
import { StateView } from "@/components/StateView";
import { MoviePoster } from "@/components/MoviePoster";
import { RADII, SPACING } from "@/constants/layout";
import { resolveImageUrl } from "@/services/imageService";
import { getWatchlist, removeFromWatchlist, type WatchlistItem } from "@/services/watchlistService";
import { useTheme } from "@/styles/ThemeProvider";
import { useResponsive } from "@/hooks/useResponsive";

export function WatchlistScreen() {
  const router = useRouter();
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const { theme } = useTheme();
  const responsive = useResponsive();
  const getTokenRef = useRef(getToken);
  getTokenRef.current = getToken;

  const [items, setItems] = useState<WatchlistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (refresh = false) => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      setItems([]);
      setLoading(false);
      setError(null);
      return;
    }

    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const token = await getTokenRef.current();
      if (!token) throw new Error("Your session expired. Please sign in again.");
      const result = await getWatchlist(token, 1, 50);
      setItems(result.items);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load your watchlist.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isLoaded, isSignedIn]);

  useEffect(() => {
    void load();
  }, [load]);

  const removeItem = (item: WatchlistItem) => {
    Alert.alert("Remove from watchlist?", item.mediaItem.title, [
      { text: "Keep", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: async () => {
          setRemovingId(item.mediaItem.id);
          try {
            const token = await getTokenRef.current();
            if (!token) throw new Error("Your session expired. Please sign in again.");
            await removeFromWatchlist(token, item.mediaItem.id);
            setItems(current => current.filter(entry => entry.mediaItem.id !== item.mediaItem.id));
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
        <ScreenHeader title="My Watchlist" />
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: SPACING.md }}>
          <ActivityIndicator size="large" color={theme.colors.accent} />
          <AppText muted>Loading your collection...</AppText>
        </View>
      </Screen>
    );
  }

  if (!isSignedIn) {
    return (
      <Screen>
        <ScreenHeader title="My Watchlist" />
        <StateView
          kind="pending"
          title="Your collection starts here"
          message="Sign in to save movies and series to your personal watchlist."
          actionLabel="Discover titles"
          onAction={() => router.push("/(tabs)/discover")}
        />
      </Screen>
    );
  }

  if (error) {
    return (
      <Screen>
        <ScreenHeader title="My Watchlist" />
        <StateView kind="error" title="Couldn't load your watchlist" message={error} onRetry={() => void load()} />
      </Screen>
    );
  }

  const columns = responsive.isTablet ? 4 : 2;
  const horizontalPadding = SPACING.lg * 2;
  const gap = SPACING.md;
  const posterWidth = Math.floor((responsive.width - horizontalPadding - gap * (columns - 1)) / columns);

  return (
    <Screen>
      <ScreenHeader title="My Watchlist" />
      <FlatList
        data={items}
        keyExtractor={item => item.id}
        numColumns={columns}
        columnWrapperStyle={columns > 1 ? { gap } : undefined}
        contentContainerStyle={{ padding: SPACING.lg, paddingBottom: 48, flexGrow: 1, gap: SPACING.md }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void load(true)}
            tintColor={theme.colors.accent}
          />
        }
        ListHeaderComponent={
          <View style={{ marginBottom: SPACING.md, gap: 5 }}>
            <AppText variant="title">Your next watch.</AppText>
            <AppText muted>{items.length} {items.length === 1 ? "title" : "titles"} saved for later</AppText>
          </View>
        }
        ListEmptyComponent={
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 64, gap: SPACING.md }}>
            <AppText variant="title">Nothing saved. Yet.</AppText>
            <AppText muted style={{ textAlign: "center" }}>Find something worth watching and keep it here.</AppText>
            <AppButton label="Explore movies & series" onPress={() => router.push("/(tabs)/discover")} />
          </View>
        }
        renderItem={({ item }) => {
          const media = item.mediaItem;
          const poster = resolveImageUrl(media.posterUrl);
          const external = media.externalIds.find(value => value.provider === "IMDB") ??
            media.externalIds.find(value => value.provider === "TMDB");

          return (
            <View style={{ flex: 1, maxWidth: columns === 1 ? "100%" : `${100 / columns}%`, gap: SPACING.sm, marginBottom: SPACING.md }}>
              <View style={{ position: "relative" }}>
                <MoviePoster
                  uri={poster}
                  title={media.title}
                  year={media.year}
                  width={posterWidth}
                  onPress={() => {
                    if (!external) {
                      Alert.alert("Details unavailable", "This title has no supported provider ID.");
                      return;
                    }
                    router.push({
                      pathname: "/title/[id]",
                      params: {
                        id: external.externalId,
                        type: media.mediaType === "MOVIE" ? "movie" : "series",
                      },
                    });
                  }}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${media.title} from watchlist`}
                  onPress={() => removeItem(item)}
                  disabled={removingId === media.id}
                  style={{
                    position: "absolute",
                    top: 8,
                    right: 8,
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: "rgba(0,0,0,0.82)",
                    borderWidth: 1,
                    borderColor: "rgba(255,255,255,0.2)",
                  }}
                >
                  <AppText color="#FFFFFF">{removingId === media.id ? "…" : "×"}</AppText>
                </Pressable>
              </View>
              <AppText muted variant="caption">
                Added {new Date(item.addedAt).toLocaleDateString()}
              </AppText>
            </View>
          );
        }}
      />
    </Screen>
  );
}
