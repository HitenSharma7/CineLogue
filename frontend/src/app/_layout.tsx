import { ClerkProvider } from '@clerk/expo';
import '../../global.css';
import { tokenCache } from '@clerk/expo/token-cache';
import React, { useCallback, useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SplashOverlay } from '@/components/SplashOverlay';
import { ChristmasAtmosphere } from '@/components/ChristmasAtmosphere';
import { markSplashShown, splashAlreadyShown } from '@/hooks/AppFlow';
import { ThemeProvider, useTheme } from '@/styles/ThemeProvider';

const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "";

if (!publishableKey) {
  throw new Error("Missing EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY. Add your key to .env.\nRun: 1) clerk auth login  2) clerk link  3) clerk env pull — then restart the dev server.");
}

SplashScreen.preventAutoHideAsync().catch(() => {});

function Root() {
  const { theme } = useTheme();
  const [showSplash, setShowSplash] = useState(!splashAlreadyShown());

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  const done = useCallback(() => {
    markSplashShown();
    setShowSplash(false);
  }, []);

  return (
    <>
      <StatusBar style={theme.isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.colors.background }, animation: 'fade' }} />
      {theme.id === 'christmas' ? <ChristmasAtmosphere /> : null}
      {showSplash ? <SplashOverlay onDone={done} /> : null}
    </>
  );
}

export default function RootLayout() {
  return (
    <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaProvider>
          <ThemeProvider>
            <Root />
          </ThemeProvider>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </ClerkProvider>
  );
}
