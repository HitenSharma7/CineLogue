import React, { useRef, useState } from "react";
import { Alert } from "react-native";
import { useAuth } from "@clerk/expo";
import { AppButton } from "@/components/AppButton";
import type { TitleDetails } from "@/type/movie";
import { markTitleWatched } from "@/services/watchHistoryService";

export function WatchHistoryAction({ title }: { title: TitleDetails }) {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const getTokenRef = useRef(getToken);
  getTokenRef.current = getToken;
  const [busy, setBusy] = useState(false);
  const [marked, setMarked] = useState(false);

  const onMarkWatched = async () => {
    if (busy) return;
    if (!isSignedIn) {
      Alert.alert("Sign in required", "Sign in to add titles to your watch history.");
      return;
    }
    setBusy(true);
    try {
      const token = await getTokenRef.current();
      if (!token) throw new Error("Your session expired. Please sign in again.");
      await markTitleWatched(token, title);
      setMarked(true);
      Alert.alert(marked ? "Repeat watch recorded" : "Added to history", marked ? "Another viewing has been added to your watch history." : "This title is now in your watch history.");
    } catch (error) {
      Alert.alert("Couldn't update watch history", error instanceof Error ? error.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppButton
      label={marked ? "↻ Log another watch" : "✓ Mark as Watched"}
      variant="secondary"
      style={{ height: 52, borderRadius: 16 }}
      loading={busy}
      disabled={!isLoaded || busy}
      onPress={() => void onMarkWatched()}
    />
  );
}
