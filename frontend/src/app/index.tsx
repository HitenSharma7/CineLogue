import React, { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@clerk/expo';
import { hasOnboarded } from '@/hooks/AppFlow';
import { useTheme } from '@/styles/ThemeProvider';

export default function Index() {
  const router = useRouter();
  const { theme } = useTheme();
  const { isLoaded, isSignedIn } = useAuth();

  useEffect(() => {
    let alive = true;

    if (!isLoaded) return;

    if (isSignedIn) {
      router.replace('/complete-profile');
      return;
    }

    hasOnboarded().then((seen) => {
      if (alive) router.replace(seen ? '/(tabs)/home' : '/onboarding');
    });

    return () => {
      alive = false;
    };
  }, [isLoaded, isSignedIn, router]);

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background, alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator color={theme.colors.accent} />
    </View>
  );
}
