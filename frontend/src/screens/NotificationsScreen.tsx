import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, View } from "react-native";
import { useAuth } from "@clerk/expo";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { AppText } from "@/components/AppText";
import { Screen } from "@/components/Screen";
import { ScreenHeader } from "@/components/ScreenHeader";
import { SPACING, RADII } from "@/constants/layout";
import { ApiError } from "@/services/apiClient";
import { getNotifications, markAllNotificationsRead, markNotificationRead, type NotificationItem } from "@/services/notificationsService";
import { useTheme } from "@/styles/ThemeProvider";

function relativeTime(value: string) {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) return "Just now";
  if (seconds < 3600) return Math.floor(seconds / 60) + "m ago";
  if (seconds < 86400) return Math.floor(seconds / 3600) + "h ago";
  if (seconds < 604800) return Math.floor(seconds / 86400) + "d ago";
  return new Date(value).toLocaleDateString();
}

export default function NotificationsScreen() {
  const { theme } = useTheme();
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const router = useRouter();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true); else setLoading(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) throw new ApiError("http", "Your session expired. Please sign in again.", 401);
      const page = await getNotifications(token, 1);
      setItems(page.notifications);
      setUnreadCount(page.unreadCount);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load notifications.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [getToken]);

  useEffect(() => {
    if (isLoaded && isSignedIn) void load();
    else if (isLoaded) setLoading(false);
  }, [isLoaded, isSignedIn, load]);

  const markAll = async () => {
    if (busy || unreadCount === 0) return;
    setBusy(true);
    try {
      const token = await getToken();
      if (!token) throw new ApiError("http", "Your session expired. Please sign in again.", 401);
      await markAllNotificationsRead(token);
      setItems(current => current.map(item => ({ ...item, readAt: item.readAt ?? new Date().toISOString() })));
      setUnreadCount(0);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not mark notifications as read.");
    } finally { setBusy(false); }
  };

  const openItem = async (item: NotificationItem) => {
    if (!item.readAt) {
      try {
        const token = await getToken();
        if (token) await markNotificationRead(token, item.id);
        setItems(current => current.map(row => row.id === item.id ? { ...row, readAt: new Date().toISOString() } : row));
        setUnreadCount(count => Math.max(0, count - 1));
      } catch { /* Keep the notification visible even if read sync fails. */ }
    }
    if (item.type === "REVIEW_LIKED" && item.entityId) router.push("/title/" + item.entityId);
    else if (item.actor?.username) router.push({ pathname: "/user/[id]", params: { id: item.actor.username } });
  };

  if (!isLoaded || loading) return <Screen><ScreenHeader title="Notifications" /><View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}><ActivityIndicator color={theme.colors.accent} size="large" /></View></Screen>;
  if (!isSignedIn) return <Screen><ScreenHeader title="Notifications" /><View style={{ padding: SPACING.lg }}><AppText muted>Sign in to see your notifications.</AppText></View></Screen>;

  return (
    <Screen>
      <ScreenHeader title="Notifications" />
      <View style={{ paddingHorizontal: SPACING.lg, paddingBottom: SPACING.md, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <AppText muted>{unreadCount ? unreadCount + " unread" : "You're all caught up"}</AppText>
        <Pressable onPress={markAll} disabled={busy || unreadCount === 0} hitSlop={10}>
          <AppText color={unreadCount ? theme.colors.accent : theme.colors.textMuted}>Mark all read</AppText>
        </Pressable>
      </View>
      {error ? <AppText color={theme.colors.danger} style={{ paddingHorizontal: SPACING.lg, paddingBottom: SPACING.md }}>{error}</AppText> : null}
      <FlatList
        data={items}
        keyExtractor={item => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} tintColor={theme.colors.accent} />}
        contentContainerStyle={{ paddingHorizontal: SPACING.lg, paddingBottom: SPACING.xxxl, flexGrow: 1 }}
        ListEmptyComponent={<View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: SPACING.xl, gap: SPACING.md }}><Ionicons name="notifications-outline" size={42} color={theme.colors.textMuted} /><AppText variant="title">No notifications yet</AppText><AppText muted style={{ textAlign: "center" }}>When something happens in your CineLogue circle, you'll find it here.</AppText></View>}
        renderItem={({ item }) => (
          <Pressable onPress={() => void openItem(item)} style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: SPACING.md, padding: SPACING.md, marginBottom: SPACING.sm, borderRadius: RADII.lg, backgroundColor: item.readAt ? theme.colors.surface : theme.colors.surfaceElevated, borderWidth: 1, borderColor: item.readAt ? theme.colors.border : theme.colors.accent + "55", opacity: pressed ? 0.75 : 1 })}>
            <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: theme.colors.background, alignItems: "center", justifyContent: "center" }}>
              <Ionicons name={item.type === "REVIEW_LIKED" ? "heart" : "people"} size={20} color={theme.colors.accent} />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <AppText>{item.message}</AppText>
              <AppText muted variant="caption">{relativeTime(item.createdAt)}</AppText>
            </View>
            {!item.readAt ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: theme.colors.accent }} /> : null}
          </Pressable>
        )}
      />
    </Screen>
  );
}
