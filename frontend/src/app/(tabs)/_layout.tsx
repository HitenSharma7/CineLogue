
import React, { useEffect } from 'react';

import {
  View,
  Text,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  type ColorValue,
} from 'react-native';

import { Tabs } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';

import { useTheme } from '@/styles/ThemeProvider';

// --------------------------------------------------
// TYPES
// --------------------------------------------------

type CinemaRoute = {
  key: string;
  name: string;
};

type CinemaDockProps = {
  state: {
    index: number;
    routes: CinemaRoute[];
  };

  descriptors: Record<
    string,
    {
      options: {
        title?: string;
      };
    }
  >;

  emitter: {
    emit: (event: any) => any;
  };

  navigateToTab: (routeKey: string) => void;
};

// --------------------------------------------------
// CONFIGURATION
// --------------------------------------------------

const ICONS: Record<
  string,
  {
    ios: string;
    android: string;
    web: string;
  }
> = {
  home: {
    ios: 'house.fill',
    android: 'home',
    web: 'home',
  },

  discover: {
    ios: 'safari.fill',
    android: 'explore',
    web: 'explore',
  },

  search: {
    ios: 'magnifyingglass',
    android: 'search',
    web: 'search',
  },

  watchlist: {
    ios: 'bookmark.fill',
    android: 'bookmark',
    web: 'bookmark',
  },

  profile: {
    ios: 'person.fill',
    android: 'person',
    web: 'person',
  },
};

const SPRING_CONFIG = {
  damping: 15,
  stiffness: 170,
  mass: 0.7,
};

// --------------------------------------------------
// ANIMATED TAB
// --------------------------------------------------

function CinemaTab({
  route,
  focused,
  emitter,
  navigateToTab,
  descriptors,
  theme,
  scale,
}: {
  route: CinemaRoute;
  focused: boolean;
  emitter: CinemaDockProps['emitter'];
  navigateToTab: CinemaDockProps['navigateToTab'];
  descriptors: CinemaDockProps['descriptors'];
  theme: ReturnType<typeof useTheme>['theme'];
  scale: number;
}) {
  const progress = useSharedValue(focused ? 1 : 0);

  useEffect(() => {
    progress.value = withSpring(
      focused ? 1 : 0,
      SPRING_CONFIG
    );
  }, [focused, progress]);

  // Floating icon
  const iconStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: -4 * scale * progress.value },
      { scale: 0.9 + 0.1 * progress.value },
    ],
  }));

  // Active medallion
  const medallionStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [
      { scale: 0.75 + progress.value * 0.25 },
    ],
  }));

  // Active indicator
  const indicatorStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [
      { scale: progress.value },
    ],
  }));

  const accent = theme.colors.accent;

  const label =
    descriptors[route.key]?.options?.title ?? route.name;

  const onPress = () => {
    const event = emitter.emit({
      type: 'tabPress',
      target: route.key,
      canPreventDefault: true,
    });

    if (!focused && !event?.defaultPrevented) {
      navigateToTab(route.key);
    }
  };

  const onLongPress = () => {
    emitter.emit({
      type: 'tabLongPress',
      target: route.key,
    });
  };

  const medallionSize = 38 * scale;

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="tab"
      accessibilityLabel={String(label)}
      accessibilityState={{ selected: focused }}
      style={[
        styles.tabItem,
        {
          height: 56 * scale,
        },
      ]}
    >
      {/* ICON AREA */}
      <Animated.View
        style={[
          styles.iconArea,
          {
            width: 44 * scale,
            height: 32 * scale,
          },
          iconStyle,
        ]}
      >
        {/* Raised medallion */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.medallion,
            {
              width: medallionSize,
              height: medallionSize,
              borderRadius: medallionSize / 2,
              borderColor: accent,
              backgroundColor: theme.colors.background,
              shadowColor: accent,
            },
            medallionStyle,
          ]}
        >
          <View
            style={[
              styles.medallionInner,
              {
                width: 31 * scale,
                height: 31 * scale,
                borderRadius: 16 * scale,
                borderColor: accent,
              },
            ]}
          />
        </Animated.View>

        {/* Platform-specific icons */}
        <SymbolView
          name={ICONS[route.name] as never}
          tintColor={
            (focused
              ? accent
              : theme.colors.textMuted) as ColorValue
          }
          size={(focused ? 21 : 19) * scale}
        />
      </Animated.View>

      {/* LABEL */}
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.85}
        style={[
          styles.label,
          {
            color: focused
              ? theme.colors.text
              : theme.colors.textMuted,
            fontWeight: focused ? '800' : '600',
            fontSize: 9.5 * scale,
            letterSpacing: 0.15 * scale,
            marginTop: 0,
          },
        ]}
      >
        {label}
      </Text>

      {/* ACTIVE GOLD INDICATOR */}
      <Animated.View
        style={[
          styles.indicator,
          {
            width: 3 * scale,
            height: 3 * scale,
            borderRadius: 1.5 * scale,
            backgroundColor: accent,
            shadowColor: accent,
          },
          indicatorStyle,
        ]}
      />
    </Pressable>
  );
}

// --------------------------------------------------
// MAIN CINEMA DOCK
// --------------------------------------------------

function CinemaDock(props: CinemaDockProps) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const accent = theme.colors.accent;

  // Responsive scaling
  const scale = Math.max(
    0.84,
    Math.min(1.08, width / 390)
  );

  const dockHeight = 62 * scale;
  const horizontalPadding = Math.max(7, 10 * scale);

  return (
    <View
      style={[
        styles.dockWrapper,
        {
          paddingHorizontal: horizontalPadding,
          paddingTop: 4 * scale,
          paddingBottom: insets.bottom,
        },
      ]}
    >
      <View
        style={[
          styles.dock,
          {
            height: dockHeight,
            borderRadius: 22 * scale,
            backgroundColor: theme.colors.tabBar,
            borderColor: accent,
            shadowColor: accent,
          },
        ]}
      >
        {/* NAVIGATION */}
        <View
          style={[
            styles.navigationRow,
            {
              paddingTop: 2 * scale,
            },
          ]}
        >
          {props.state.routes.map((route, index) => (
            <CinemaTab
              key={route.key}
              route={route}
              focused={props.state.index === index}
              emitter={props.emitter}
              navigateToTab={props.navigateToTab}
              descriptors={props.descriptors}
              theme={theme}
              scale={scale}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

// --------------------------------------------------
// EXPO ROUTER TABS
// --------------------------------------------------

export default function TabsLayout() {
  const { theme } = useTheme();

  return (
    <Tabs
      tabBar={(props) => (
        <CinemaDock {...props} />
      )}
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,

        sceneStyle: {
          backgroundColor: theme.colors.background,
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{ title: 'Home' }}
      />

      <Tabs.Screen
        name="discover"
        options={{ title: 'Discover' }}
      />

      <Tabs.Screen
        name="search"
        options={{ title: 'Search' }}
      />

      <Tabs.Screen
        name="watchlist"
        options={{ title: 'Watchlist' }}
      />

      <Tabs.Screen
        name="profile"
        options={{ title: 'Profile' }}
      />
    </Tabs>
  );
}

// --------------------------------------------------
// STYLES
// --------------------------------------------------

const styles = StyleSheet.create({
  dockWrapper: {
    width: '100%',
    backgroundColor: 'transparent',
  },

  dock: {
    borderWidth: 0.7,
    position: 'relative',
    overflow: 'visible',

    shadowOffset: {
      width: 0,
      height: -2,
    },

    shadowOpacity: 0.16,
    shadowRadius: 8,
    elevation: 8,
  },

  // Curved film strip
  filmFrame: {
    position: 'absolute',
    top: -1,
    left: 0,
    right: 0,
    zIndex: 1,
  },

  // Clapperboard
  clapperboard: {
    position: 'absolute',
    zIndex: 5,
    left: '50%',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Navigation
  navigationRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 5,
  },

  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Icon
  iconArea: {
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 3,
  },

  // Gold medallion
  medallion: {
    position: 'absolute',
    borderWidth: 1.4,
    alignItems: 'center',
    justifyContent: 'center',

    shadowOpacity: 0.28,
    shadowRadius: 6,

    shadowOffset: {
      width: 0,
      height: 0,
    },

    elevation: 5,
  },

  medallionInner: {
    position: 'absolute',
    borderWidth: 0.6,
    opacity: 0.42,
  },

  // Labels
  label: {
    textAlign: 'center',
    maxWidth: '100%',
  },

  // Active indicator
  indicator: {
    marginTop: 3,

    shadowOpacity: 0.85,
    shadowRadius: 5,

    shadowOffset: {
      width: 0,
      height: 0,
    },
  },
});
