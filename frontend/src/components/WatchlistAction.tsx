import React, { useEffect, useRef, useState } from "react";
import { Alert } from "react-native";
import { useAuth } from "@clerk/expo";
import { AppButton } from "@/components/AppButton";
import type { TitleDetails } from "@/type/movie";
import { addToWatchlist, getWatchlist } from "@/services/watchlistService";

export function WatchlistAction({ title }: { title: TitleDetails }) {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const getTokenRef = useRef(getToken);
  getTokenRef.current = getToken;
  const [busy, setBusy] = useState(false);
  const [added, setAdded] = useState(false);
  const provider = title.ids.imdb ? "IMDB" : "TMDB";
  const providerId = title.ids.imdb ?? (title.ids.tmdb !== null ? String(title.ids.tmdb) : null);

  useEffect(() => {
    let active = true;
    async function checkSaved() {
      if (!isLoaded || !isSignedIn || !providerId) {
        if (active) setAdded(false);
        return;
      }
      try {
        const token = await getTokenRef.current();
        if (!token) return;
        let page = 1;
        let saved = false;
        let pages = 1;

        // Search every page so an older saved title is not offered as a duplicate.
        do {
          const result = await getWatchlist(token, page, 50);
          saved = result.items.some(item =>
            item.mediaItem.externalIds.some(external =>
              external.provider === provider && external.externalId === providerId,
            ),
          );
          pages = result.pagination.pages;
          page += 1;
        } while (!saved && page <= pages);

        if (active) setAdded(saved);
      } catch {
        // Keep the save action available if this optional lookup fails.
      }
    }
    void checkSaved();
    return () => { active = false; };
  }, [isLoaded, isSignedIn, provider, providerId]);

  const onAdd = async () => {
    if (busy || added) return;
    if (!isSignedIn) {
      Alert.alert("Sign in required", "Sign in to save titles to your watchlist.");
      return;
    }
    setBusy(true);
    try {
      const token = await getTokenRef.current();
      if (!token) throw new Error("Your session expired. Please sign in again.");
      await addToWatchlist(token, title);
      setAdded(true);
      Alert.alert("Saved", "This title is now in your watchlist.");
    } catch (error) {
      Alert.alert("Couldn't save title", error instanceof Error ? error.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppButton
      label={added ? "✓ Added to Watchlist" : "＋ Add to Watchlist"}
      variant="primary"
      style={{ height: 56, borderRadius: 16 }}
      loading={busy}
      disabled={!isLoaded || busy || added}
      onPress={() => void onAdd()}
    />
  );
}
