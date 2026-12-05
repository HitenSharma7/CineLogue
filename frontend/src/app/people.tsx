import React, { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Pressable, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppText } from '@/components/AppText';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { RADII, SPACING } from '@/constants/layout';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { searchUsers, type UserSearchResult } from '@/services/usersService';
import { useTheme } from '@/styles/ThemeProvider';

export default function PeopleScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState<UserSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const debounced = useDebouncedValue(query, 350);

  useEffect(() => {
    const q = debounced.trim();
    if (q.length < 2) { setUsers([]); setError(null); setLoading(false); return; }
    let active = true;
    setLoading(true);
    searchUsers(q).then(result => {
      if (active) { setUsers(result); setError(null); }
    }).catch((e: unknown) => {
      if (active) setError(e instanceof Error ? e.message : 'Could not search members.');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [debounced]);

  return (
    <Screen>
      <ScreenHeader title="Find people" />
      <View style={{ paddingHorizontal: SPACING.lg, paddingBottom: SPACING.md }}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search by name or username"
          placeholderTextColor={theme.colors.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          style={{ minHeight: 50, paddingHorizontal: SPACING.lg, borderRadius: RADII.lg, borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surface, color: theme.colors.text }}
        />
      </View>
      {loading ? <ActivityIndicator color={theme.colors.accent} style={{ marginTop: SPACING.xl }} /> :
        error ? <AppText color={theme.colors.danger} style={{ padding: SPACING.lg }}>{error}</AppText> :
        query.trim().length < 2 ? <AppText muted style={{ padding: SPACING.lg }}>Enter at least two characters to find CineLogue members.</AppText> :
        users.length === 0 ? <AppText muted style={{ padding: SPACING.lg }}>No members found for “{debounced.trim()}”.</AppText> :
        <FlatList
          data={users}
          keyExtractor={item => item.id}
          contentContainerStyle={{ paddingHorizontal: SPACING.lg, paddingBottom: SPACING.xxxl, gap: SPACING.sm }}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <Pressable
              onPress={() => router.push({ pathname: '/user/[id]', params: { id: item.username } })}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: SPACING.md, padding: SPACING.md, borderRadius: RADII.lg, backgroundColor: theme.colors.surface, opacity: pressed ? 0.7 : 1 })}
            >
              {item.avatarUrl ? <Image source={{ uri: item.avatarUrl }} style={{ width: 52, height: 52, borderRadius: 26 }} /> :
                <View style={{ width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.surfaceElevated }}><AppText variant="title">{item.displayName.charAt(0).toUpperCase()}</AppText></View>}
              <View style={{ flex: 1, gap: 3 }}>
                <AppText variant="button">{item.displayName}</AppText>
                <AppText muted>@{item.username}</AppText>
              </View>
              <AppText color={theme.colors.textMuted}>›</AppText>
            </Pressable>
          )}
        />}
    </Screen>
  );
}
