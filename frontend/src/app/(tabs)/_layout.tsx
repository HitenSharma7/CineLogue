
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

import Svg, {
  Path,
  Circle,
  Defs,
  LinearGradient,
  Stop,
  Rect,
} from 'react-native-svg';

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

// Film perforations
const FILM_HOLES: [number, number][] = [
  [9, 30],
  [29, 25],
  [49, 15],
  [69, 9],
  [89, 7],
  [109, 10],
  [129, 19],
  [149, 26],
  [169, 29],
  [191, 29],
  [211, 26],
  [231, 19],
  [251, 10],
  [271, 7],
  [291, 9],
  [311, 15],
  [331, 25],
  [351, 30],
];

// --------------------------------------------------
// CINEMATIC FILM FRAME
// --------------------------------------------------

function FilmFrame({
  accent,
  scale,
}: {
  accent: string;
  scale: number;
}) {
  return (
    <View
      pointerEvents="none"
      style={[
        styles.filmFrame,
        {
          height: 36 * scale,
        },
      ]}
    >
      <Svg
        width="100%"
        height={36 * scale}
        viewBox="0 0 360 43"
        preserveAspectRatio="none"
      >
        <Defs>
          <LinearGradient
            id="cinemaGold"
            x1="0"
            y1="0"
            x2="0"
            y2="1"
          >
            <Stop offset="0" stopColor="#FFF0B5" />
            <Stop offset="0.35" stopColor={accent} />
            <Stop offset="0.7" stopColor="#A77B36" />
            <Stop offset="1" stopColor="#E9C77D" />
          </LinearGradient>
        </Defs>

        {/* Soft golden illumination */}
        <Path
          d="M0 30 C32 30 35 5 78 5 C120 5 130 28 180 28 C230 28 240 5 282 5 C325 5 328 30 360 30"
          stroke={accent}
          strokeWidth="7"
          opacity="0.11"
          fill="none"
        />

        {/* Main curved metallic frame */}
        <Path
          d="M0 30 C32 30 35 5 78 5 C120 5 130 28 180 28 C230 28 240 5 282 5 C325 5 328 30 360 30"
          stroke="url(#cinemaGold)"
          strokeWidth="1.7"
          fill="none"
        />

        {/* Film perforations */}
        {FILM_HOLES.map(([x, y], index) => (
          <Circle
            key={index}
            cx={x}
            cy={y}
            r="2.6"
            fill={accent}
            opacity="0.45"
          />
        ))}

        {/* Secondary decorative curves */}
        <Path
          d="M0 35 C55 35 65 13 100 13"
          stroke={accent}
          strokeWidth="0.6"
          opacity="0.2"
          fill="none"
        />

        <Path
          d="M260 13 C295 13 305 35 360 35"
          stroke={accent}
          strokeWidth="0.6"
          opacity="0.2"
          fill="none"
        />
      </Svg>
    </View>
  );
}

// --------------------------------------------------
// CENTRE CLAPPERBOARD
// --------------------------------------------------

function Clapperboard({
  accent,
  scale,
}: {
  accent: string;
  scale: number;
}) {
  const size = 28 * scale;

  return (
    <View
      pointerEvents="none"
      style={[
        styles.clapperboard,
        {
          width: size,
          height: 26 * scale,
          marginLeft: -size / 2,
          top: -12 * scale,
        },
      ]}
    >
      <Svg
        width={size}
        height={26 * scale}
        viewBox="0 0 32 29"
      >
        <Defs>
          <LinearGradient
            id="clapperGold"
            x1="0"
            y1="0"
            x2="1"
            y2="1"
          >
            <Stop offset="0" stopColor="#FFF0B5" />
            <Stop offset="1" stopColor={accent} />
          </LinearGradient>
        </Defs>

        <Path
          d="M5 5 L26 1 L29 7 L7 11 Z"
          fill="url(#clapperGold)"
        />

        <Path
          d="M10 4 L13 3 L16 9 L13 10 Z"
          fill="#17130E"
        />

        <Path
          d="M19 2 L22 2 L25 8 L22 8 Z"
          fill="#17130E"
        />

        <Rect
          x="7"
          y="10"
          width="22"
          height="16"
          rx="2"
          stroke={accent}
          strokeWidth="1.2"
          fill="#17130E"
        />

        <Path
          d="M16 14 L16 22 L22 18 Z"
          fill={accent}
        />
      </Svg>
    </View>
  );
}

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
      { translateY: -8 * scale * progress.value },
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

  const medallionSize = 49 * scale;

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
          height: 65 * scale,
        },
      ]}
    >
      {/* ICON AREA */}
      <Animated.View
        style={[
          styles.iconArea,
          {
            width: 53 * scale,
            height: 42 * scale,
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
                width: 40 * scale,
                height: 40 * scale,
                borderRadius: 20 * scale,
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
          size={(focused ? 24 : 21) * scale}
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
            fontSize: 10.5 * scale,
            letterSpacing: 0.15 * scale,
            marginTop: 1 * scale,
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
            width: 4 * scale,
            height: 4 * scale,
            borderRadius: 2 * scale,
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

  const dockHeight = 80 * scale;
  const horizontalPadding = Math.max(7, 10 * scale);

  return (
    <View
      style={[
        styles.dockWrapper,
        {
          paddingHorizontal: horizontalPadding,
          paddingTop: 10 * scale,
          paddingBottom: insets.bottom,
        },
      ]}
    >
      <View
        style={[
          styles.dock,
          {
            height: dockHeight,
            borderRadius: 27 * scale,
            backgroundColor: theme.colors.tabBar,
            borderColor: accent,
            shadowColor: accent,
          },
        ]}
      >
        {/* CURVED FILM FRAME */}
        <FilmFrame
          accent={accent}
          scale={scale}
        />

        {/* CENTRE CLAPPERBOARD */}
        <Clapperboard
          accent={accent}
          scale={scale}
        />

        {/* NAVIGATION */}
        <View
          style={[
            styles.navigationRow,
            {
              paddingTop: 8 * scale,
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
    borderWidth: 0.8,
    borderTopWidth: 0.6,
    position: 'relative',
    overflow: 'visible',

    shadowOffset: {
      width: 0,
      height: -3,
    },

    shadowOpacity: 0.24,
    shadowRadius: 12,
    elevation: 12,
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
    paddingHorizontal: 2,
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

    shadowOpacity: 0.65,
    shadowRadius: 10,

    shadowOffset: {
      width: 0,
      height: 0,
    },

    elevation: 10,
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
