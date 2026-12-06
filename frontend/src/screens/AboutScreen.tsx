import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  LayoutChangeEvent,
  Linking,
  Pressable,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';

import { AppText } from '@/components/AppText';
import { Screen } from '@/components/Screen';
import { useTheme } from '@/styles/ThemeProvider';

/* -------------------------------------------------------------------------- */
/*  DATA                                                                      */
/* -------------------------------------------------------------------------- */

const FEATURES = [
  {
    number: '01',
    title: 'Discover',
    description:
      'Explore trending, popular and anticipated movies and series. Find your next obsession.',
    symbol: '⌕',
  },
  {
    number: '02',
    title: 'Explore collections',
    description:
      'Dive into handpicked collections, hidden gems, cult classics and stories beyond borders.',
    symbol: '▤',
  },
  {
    number: '03',
    title: 'Keep track',
    description:
      'Build your watchlist, maintain your viewing history and keep your cinematic journey organised.',
    symbol: '◷',
  },
  {
    number: '04',
    title: 'Connect',
    description:
      'Share your taste, discover fellow cinephiles and find people who love the same stories.',
    symbol: '◎',
  },
];

// TODO: edit `role` and `line` for each creator however you like.
const CREATORS = [
  {
    number: '01',
    name: 'Hiten Sharma',
    initials: 'HS',
    role: 'Co-creator',
    line: 'Building CineLogue with a passion for cinema, technology and community.',
    image: require('../../assets/creators/Hiten.png'),
    linkedin: 'https://www.linkedin.com/in/hiten-sharma-531796319/',
  },
  {
    number: '02',
    name: 'Dhruv Malhotra',
    initials: 'DM',
    role: 'Co-creator',
    line: 'Turning a shared love for cinema into a platform for cinephiles.',
    image: require('../../assets/creators/dhruv.png'),
    linkedin: 'https://www.linkedin.com/in/dhruv-malhotra-971547245/',
  },
  {
    number: '03',
    name: 'Armaandeep Singh',
    initials: 'AS',
    role: 'Co-creator',
    line: 'Helping bring the CineLogue vision to life.',
    image: require('../../assets/creators/armaan.png'),
    linkedin: 'https://www.linkedin.com/in/armaan-singh-6b77b4316/',
  },
];

const TICKER = [
  'DISCOVER',
  'EXPERIENCE',
  'REMEMBER',
  'TASTE DNA',
  'WATCHLIST',
  'HIDDEN GEMS',
  'CULT CLASSICS',
  'CINEPHILES',
];

/* -------------------------------------------------------------------------- */
/*  SCROLL + REVEAL SYSTEM                                                    */
/* -------------------------------------------------------------------------- */

type ScrollCtxValue = {
  scrollY: Animated.Value;
  lastY: React.MutableRefObject<number>;
  height: number;
  reduceMotion: boolean;
};

const ScrollCtx = createContext<ScrollCtxValue>({
  scrollY: new Animated.Value(0),
  lastY: { current: 0 },
  height: 800,
  reduceMotion: false,
});

const RevealCtx = createContext<Animated.Value>(new Animated.Value(1));

type From = 'up' | 'left' | 'right' | 'scale';

/**
 * Wrap a top-level block of the page. When it scrolls into view its
 * progress goes 0 -> 1 once; <Stagger> children animate off that progress.
 * Must be a direct child of the ScrollView content container.
 */
function Reveal({
  children,
  style,
  duration = 1300,
}: {
  children: React.ReactNode;
  style?: any;
  duration?: number;
}) {
  const { scrollY, lastY, height, reduceMotion } = useContext(ScrollCtx);
  const progress = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const layoutY = useRef<number | null>(null);
  const done = useRef(reduceMotion);

  const check = useCallback(
    (sy: number) => {
      if (done.current || layoutY.current == null) return;
      if (sy + height * 0.9 > layoutY.current) {
        done.current = true;
        Animated.timing(progress, {
          toValue: 1,
          duration,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }).start();
      }
    },
    [height, duration, progress],
  );

  useEffect(() => {
    const id = scrollY.addListener(({ value }) => check(value));
    return () => scrollY.removeListener(id);
  }, [scrollY, check]);

  const onLayout = (e: LayoutChangeEvent) => {
    layoutY.current = e.nativeEvent.layout.y;
    check(lastY.current);
  };

  const opacity = progress.interpolate({
    inputRange: [0, 0.35],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });
  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [28, 0],
  });

  return (
    <RevealCtx.Provider value={progress}>
      <Animated.View
        onLayout={onLayout}
        style={[style, { opacity, transform: [{ translateY }] }]}
      >
        {children}
      </Animated.View>
    </RevealCtx.Provider>
  );
}

/** Child of <Reveal>: animates in with a delay based on its index. */
function Stagger({
  children,
  index = 0,
  from = 'up',
  style,
}: {
  children: React.ReactNode;
  index?: number;
  from?: From;
  style?: any;
}) {
  const progress = useContext(RevealCtx);
  const start = Math.min(index * 0.1, 0.5);
  const end = start + 0.5;

  const opacity = progress.interpolate({
    inputRange: [start, end],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const travel = progress.interpolate({
    inputRange: [start, end],
    outputRange: [from === 'left' ? -56 : from === 'right' ? 56 : 40, 0],
    extrapolate: 'clamp',
  });
  const scale = progress.interpolate({
    inputRange: [start, end],
    outputRange: [0.86, 1],
    extrapolate: 'clamp',
  });

  const transform =
    from === 'up'
      ? [{ translateY: travel }]
      : from === 'scale'
        ? [{ scale }]
        : [{ translateX: travel }];

  return (
    <Animated.View style={[style, { opacity, transform }]}>
      {children}
    </Animated.View>
  );
}

/* -------------------------------------------------------------------------- */
/*  SMALL PIECES                                                              */
/* -------------------------------------------------------------------------- */

function SectionHeading({
  eyebrow,
  title,
  description,
  mutedColor,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  mutedColor: string;
}) {
  return (
    <View className="gap-2">
      <Stagger index={0}>
        <Text className="text-[10px] font-extrabold uppercase tracking-[2.8px] text-violet-400">
          {eyebrow}
        </Text>
      </Stagger>
      <Stagger index={1}>
        <AppText variant="heading">{title}</AppText>
      </Stagger>
      {description ? (
        <Stagger index={2}>
          <Text style={{ color: mutedColor }} className="text-sm leading-6">
            {description}
          </Text>
        </Stagger>
      ) : null}
    </View>
  );
}

function FeatureCard({
  number,
  title,
  description,
  symbol,
  colors,
}: {
  number: string;
  title: string;
  description: string;
  symbol: string;
  colors: any;
}) {
  return (
    <View
      className="flex-1 rounded-2xl border p-4"
      style={{
        backgroundColor: colors.surface,
        borderColor: colors.border,
      }}
    >
      <View className="mb-5 flex-row items-center justify-between">
        <Text className="text-2xl font-light" style={{ color: colors.accent }}>
          {symbol}
        </Text>
        <Text
          className="text-[10px] font-bold tracking-[2px]"
          style={{ color: colors.muted }}
        >
          {number}
        </Text>
      </View>

      <AppText variant="body" className="font-bold">
        {title}
      </AppText>

      <Text
        className="mt-2 text-xs leading-[21px]"
        style={{ color: colors.muted }}
      >
        {description}
      </Text>
    </View>
  );
}

/** Endless looping text ticker. */
function Marquee({ colors }: { colors: any }) {
  const [w, setW] = useState(0);
  const x = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!w) return;
    x.setValue(0);
    const loop = Animated.loop(
      Animated.timing(x, {
        toValue: -w,
        duration: w * 24,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [w, x]);

  const copy = (
    <View style={{ flexDirection: 'row', flexShrink: 0 }}>
      {TICKER.map((t) => (
        <View
          key={t}
          style={{ flexDirection: 'row', alignItems: 'center', flexShrink: 0 }}
        >
          <Text
            numberOfLines={1}
            className="text-[11px] font-black tracking-[3px]"
            style={{ color: colors.text, opacity: 0.85 }}
          >
            {t}
          </Text>
          <Text
            className="mx-5 text-base"
            style={{ color: colors.accent }}
          >
            ✳
          </Text>
        </View>
      ))}
    </View>
  );

  return (
    <View
      className="mb-12 overflow-hidden border-y py-4"
      style={{ borderColor: colors.border }}
    >
      <Animated.View
        style={{
          flexDirection: 'row',
          width: w ? w * 2 : 4000,
          transform: [{ translateX: x }],
        }}
      >
        <View onLayout={(e) => setW(e.nativeEvent.layout.width)}>{copy}</View>
        {copy}
      </Animated.View>
    </View>
  );
}

/** Avatar disc with a softly pulsing ring. */
function PulseAvatar({
  initials,
  size,
  colors,
}: {
  initials: string;
  size: number;
  colors: any;
}) {
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(pulse, {
        toValue: 1,
        duration: 2400,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  const ringScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.55],
  });
  const ringOpacity = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.5, 0],
  });

  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Animated.View
        style={{
          position: 'absolute',
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: 2,
          borderColor: colors.accent,
          opacity: ringOpacity,
          transform: [{ scale: ringScale }],
        }}
      />
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: 1.5,
          borderColor: colors.accent,
          backgroundColor: colors.background,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text
          className="font-black tracking-[2px]"
          style={{ color: colors.accent, fontSize: size * 0.34 }}
        >
          {initials}
        </Text>
      </View>
    </View>
  );
}

function CreatorCard({
  creator,
  index,
  isWide,
  colors,
}: {
  creator: (typeof CREATORS)[number];
  index: number;
  isWide: boolean;
  colors: any;
}) {
  const side: From = index % 2 === 0 ? 'left' : 'right';

  return (
    <Reveal style={{ marginBottom: 18 }}>
      <Stagger from={side} index={0}>
        <View
          className="overflow-hidden rounded-[30px] border"
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.border,
            paddingVertical: isWide ? 38 : 28,
            paddingHorizontal: isWide ? 36 : 24,
          }}
        >
          {/* glow */}
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: -90,
              right: -90,
              width: 260,
              height: 260,
              borderRadius: 130,
              backgroundColor: colors.accent,
              opacity: 0.1,
            }}
          />
          {/* ghost number */}
          <Text
            pointerEvents="none"
            className="font-black"
            style={{
              position: 'absolute',
              right: 14,
              bottom: -24,
              fontSize: isWide ? 190 : 150,
              lineHeight: isWide ? 200 : 160,
              color: colors.text,
              opacity: 0.05,
            }}
          >
            {creator.number}
          </Text>

          <View className="flex-row items-center justify-between">
            <Text
              className="text-[10px] font-extrabold tracking-[3px]"
              style={{ color: colors.accent }}
            >
              CREATOR {creator.number}
            </Text>
            <Text
              className="text-xl font-light"
              style={{ color: colors.accent }}
            >
              ✳
            </Text>
          </View>

          <View className="mt-7">
            <View
              style={{
                width: isWide ? 104 : 88,
                height: isWide ? 104 : 88,
                borderRadius: isWide ? 52 : 44,
                borderWidth: 2,
                borderColor: colors.accent,
                padding: 4,
                backgroundColor: colors.background,
                overflow: 'hidden',
              }}
            >
              <Image
                source={creator.image}
                style={{
                  width: '100%',
                  height: '100%',
                  borderRadius: 50,
                }}
                resizeMode="cover"
                accessibilityLabel={`${creator.name} profile image`}
              />
            </View>
          </View>

          <Text
            className="mt-7 font-black tracking-[-1px]"
            style={{
              color: colors.text,
              fontSize: isWide ? 44 : 34,
              lineHeight: isWide ? 50 : 40,
            }}
          >
            {creator.name}
          </Text>

          <Text
            className="mt-2 text-[11px] font-bold uppercase tracking-[2.5px]"
            style={{ color: colors.accent }}
          >
            {creator.role}
          </Text>

          <View
            className="my-5 h-[1px] w-full"
            style={{ backgroundColor: colors.border }}
          />

          <Text
            className="text-sm leading-7"
            style={{ color: colors.muted, maxWidth: 520 }}
          >
            {creator.line}
          </Text>

          <Pressable
            onPress={() => {
              void Linking.openURL(creator.linkedin);
            }}
            accessibilityRole="link"
            accessibilityLabel={`Open ${creator.name}'s LinkedIn profile`}
            className="mt-6 self-start flex-row items-center rounded-full border px-5 py-3"
            style={{
              borderColor: colors.accent,
              backgroundColor: colors.background,
            }}
          >
            <Text
              className="text-sm font-bold"
              style={{ color: colors.accent }}
            >
              LinkedIn
            </Text>
            <Text
              className="ml-2 text-sm font-bold"
              style={{ color: colors.accent }}
            >
              ↗
            </Text>
          </Pressable>
        </View>
      </Stagger>
    </Reveal>
  );
}

/* -------------------------------------------------------------------------- */
/*  SCREEN                                                                    */
/* -------------------------------------------------------------------------- */

export function AboutScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { width, height } = useWindowDimensions();

  const isWide = width >= 600;

  const colors = {
    background: theme.colors.background,
    surface: theme.colors.surface,
    text: theme.colors.text,
    muted: theme.colors.text,
    border: theme.colors.border,
    accent: theme.colors.accent,
  };

  const pagePadding = isWide ? 36 : 22;

  const scrollRef = useRef<any>(null);
  const scrollY = useRef(new Animated.Value(0)).current;
  const lastY = useRef(0);
  const [contentH, setContentH] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
  }, []);

  useEffect(() => {
    const id = scrollY.addListener(({ value }) => {
      lastY.current = value;
    });
    return () => scrollY.removeListener(id);
  }, [scrollY]);

  // looping bounce for the scroll cue
  const cue = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(cue, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: false,
        }),
        Animated.timing(cue, {
          toValue: 0,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: false,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [cue]);

  // slow spin for the hero asterisk
  const spin = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 12000,
        easing: Easing.linear,
        useNativeDriver: false,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [spin]);

  const spinDeg = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });
  const cueY = cue.interpolate({ inputRange: [0, 1], outputRange: [0, 8] });

  // parallax on hero
  const heroShift = scrollY.interpolate({
    inputRange: [0, 500],
    outputRange: [0, -70],
    extrapolate: 'clamp',
  });
  const heroFade = scrollY.interpolate({
    inputRange: [0, 380],
    outputRange: [1, 0.25],
    extrapolate: 'clamp',
  });

  // scroll progress bar
  const maxScroll = Math.max(1, contentH - height);
  const barWidth = scrollY.interpolate({
    inputRange: [0, maxScroll],
    outputRange: [0, width],
    extrapolate: 'clamp',
  });

  const ctx: ScrollCtxValue = { scrollY, lastY, height, reduceMotion };

  return (
    <Screen>
      <ScrollCtx.Provider value={ctx}>
        <View style={{ flex: 1 }}>
          {/* scroll progress */}
          <Animated.View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              height: 3,
              width: barWidth,
              backgroundColor: colors.accent,
              zIndex: 20,
            }}
          />

          <Animated.ScrollView
            ref={scrollRef}
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={16}
            onScroll={Animated.event(
              [{ nativeEvent: { contentOffset: { y: scrollY } } }],
              { useNativeDriver: false },
            )}
            onContentSizeChange={(_, h) => setContentH(h)}
            contentContainerStyle={{
              paddingHorizontal: pagePadding,
              paddingTop: isWide ? 30 : 18,
              paddingBottom: 56,
              width: '100%',
              maxWidth: 900,
              alignSelf: 'center',
            }}
          >
            {/* HEADER */}
            <Reveal style={{ marginBottom: 32 }} duration={900}>
              <View className="flex-row items-center justify-between">
                <Stagger from="left" index={0}>
                  <View className="flex-row items-center gap-3">
                    <View
                      className="h-11 w-11 items-center justify-center rounded-2xl border"
                      style={{
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      }}
                    >
                      <Text
                        className="text-lg font-black"
                        style={{ color: colors.accent }}
                      >
                        C.
                      </Text>
                    </View>

                    <View>
                      <Text
                        className="text-[10px] font-black tracking-[3px]"
                        style={{ color: colors.accent }}
                      >
                        CINELOGUE
                      </Text>
                      <Text
                        className="mt-1 text-xs"
                        style={{ color: colors.muted }}
                      >
                        The story behind the stories
                      </Text>
                    </View>
                  </View>
                </Stagger>

                <Stagger from="right" index={1}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Go back"
                    onPress={() => router.back()}
                    hitSlop={10}
                    className="h-10 w-10 items-center justify-center rounded-full border"
                    style={{
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    }}
                  >
                    <Text style={{ color: colors.text }} className="text-xl">
                      ‹
                    </Text>
                  </Pressable>
                </Stagger>
              </View>
            </Reveal>

            {/* HERO */}
            <Reveal style={{ marginBottom: 28 }} duration={1500}>
              <Animated.View
                style={{
                  opacity: heroFade,
                  transform: [{ translateY: heroShift }],
                }}
              >
                <View
                  className="overflow-hidden rounded-[30px] border p-6"
                  style={{
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    paddingVertical: isWide ? 56 : 44,
                    paddingHorizontal: isWide ? 38 : 25,
                    minHeight: isWide ? 520 : Math.min(height * 0.62, 560),
                    justifyContent: 'center',
                  }}
                >
                  {/* ambient glow */}
                  <View
                    pointerEvents="none"
                    style={{
                      position: 'absolute',
                      top: -120,
                      right: -120,
                      width: 340,
                      height: 340,
                      borderRadius: 170,
                      backgroundColor: colors.accent,
                      opacity: 0.12,
                    }}
                  />
                  {/* spinning asterisk */}
                  <Animated.Text
                    pointerEvents="none"
                    style={{
                      position: 'absolute',
                      top: 22,
                      right: 26,
                      fontSize: isWide ? 64 : 44,
                      color: colors.accent,
                      opacity: 0.85,
                      transform: [{ rotate: spinDeg }],
                    }}
                  >
                    ✳
                  </Animated.Text>

                  <Stagger index={0}>
                    <View className="mb-7 flex-row items-center gap-2">
                      <View
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: colors.accent }}
                      />
                      <Text
                        className="text-[10px] font-extrabold tracking-[2.8px]"
                        style={{ color: colors.accent }}
                      >
                        THE LAND OF CINEPHILES
                      </Text>
                    </View>
                  </Stagger>

                  <Stagger index={1}>
                    <Text
                      className="font-black tracking-[-2px]"
                      style={{
                        color: colors.text,
                        fontSize: isWide ? 84 : 56,
                        lineHeight: isWide ? 90 : 60,
                      }}
                    >
                      More than{'\n'}
                      <Text style={{ color: colors.accent }}>a watchlist.</Text>
                    </Text>
                  </Stagger>

                  <Stagger index={3}>
                    <Text
                      className="mt-6 text-sm leading-7"
                      style={{ color: colors.muted, maxWidth: 560 }}
                    >
                      Every story leaves something behind. A feeling, a memory,
                      a perspective. CineLogue is a space to discover those
                      stories, remember them and share the experience.
                    </Text>
                  </Stagger>

                  <Stagger index={4}>
                    <View
                      className="mt-8 h-[1px] w-full"
                      style={{ backgroundColor: colors.border }}
                    />

                    <View className="mt-5 flex-row items-center justify-between">
                      <Text
                        className="text-[10px] font-bold tracking-[2px]"
                        style={{ color: colors.muted }}
                      >
                        DISCOVER. EXPERIENCE. REMEMBER.
                      </Text>
                      <Animated.View
                        style={{ transform: [{ translateY: cueY }] }}
                      >
                        <Text
                          className="text-[10px] font-black tracking-[2px]"
                          style={{ color: colors.accent }}
                        >
                          SCROLL ↓
                        </Text>
                      </Animated.View>
                    </View>
                  </Stagger>
                </View>
              </Animated.View>
            </Reveal>

            {/* TICKER */}
            <Reveal>
              <Marquee colors={colors} />
            </Reveal>

            {/* THE IDEA */}
            <Reveal style={{ marginBottom: 64 }}>
              <View className="gap-4">
                <SectionHeading
                  eyebrow="01 / THE IDEA"
                  title="Made for people who love stories."
                  description="Movies are more than titles on a screen. They are experiences worth remembering."
                  mutedColor={colors.muted}
                />

                <Stagger index={3}>
                  <Text
                    className="text-sm leading-7"
                    style={{ color: colors.muted }}
                  >
                    CineLogue brings cinematic discovery, personal tracking and
                    community together. From mainstream favourites to
                    overlooked masterpieces, the goal is to make every
                    cinematic journey more personal.
                  </Text>
                </Stagger>
              </View>
            </Reveal>

            {/* FEATURES */}
            <Reveal style={{ marginBottom: 64 }}>
              <View className="gap-5">
                <SectionHeading
                  eyebrow="02 / THE EXPERIENCE"
                  title="Your cinematic universe."
                  description="Everything you need to make your relationship with movies and series more meaningful."
                  mutedColor={colors.muted}
                />

                <View className="flex-row flex-wrap gap-3">
                  {FEATURES.map((feature, i) => (
                    <Stagger
                      key={feature.number}
                      index={i + 3}
                      from="scale"
                      style={{ width: isWide ? '48%' : '100%' }}
                    >
                      <FeatureCard {...feature} colors={colors} />
                    </Stagger>
                  ))}
                </View>
              </View>
            </Reveal>

            {/* COMMUNITY */}
            <Reveal style={{ marginBottom: 64 }}>
              <View className="gap-4">
                <SectionHeading
                  eyebrow="03 / THE COMMUNITY"
                  title="Cinema is better together."
                  mutedColor={colors.muted}
                />

                <Stagger index={2} from="scale">
                  <View
                    className="overflow-hidden rounded-3xl border"
                    style={{
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      padding: isWide ? 32 : 22,
                    }}
                  >
                    <View
                      pointerEvents="none"
                      style={{
                        position: 'absolute',
                        bottom: -100,
                        left: -80,
                        width: 260,
                        height: 260,
                        borderRadius: 130,
                        backgroundColor: colors.accent,
                        opacity: 0.09,
                      }}
                    />
                    <Text
                      className="font-black tracking-[-1px]"
                      style={{
                        color: colors.accent,
                        fontSize: isWide ? 52 : 38,
                        lineHeight: isWide ? 58 : 44,
                      }}
                    >
                      YOUR TASTE.
                      {'\n'}
                      YOUR PEOPLE.
                    </Text>

                    <Text
                      className="mt-4 text-sm leading-7"
                      style={{ color: colors.muted }}
                    >
                      From Taste DNA to reviews and connections, CineLogue is
                      being built around the idea that everyone experiences
                      cinema differently. Discover new perspectives and find
                      your people.
                    </Text>
                  </View>
                </Stagger>
              </View>
            </Reveal>

            {/* THE CREATOR'S CUT */}
            <Reveal style={{ marginBottom: 28 }}>
              <View className="gap-4">
                <SectionHeading
                  eyebrow="04 / THE CREATOR'S CUT"
                  title="Three minds. One reel."
                  description="CineLogue is an independent project built by people passionate about technology, storytelling and the experience of cinema."
                  mutedColor={colors.muted}
                />
              </View>
            </Reveal>

            {CREATORS.map((c, i) => (
              <CreatorCard
                key={c.number}
                creator={c}
                index={i}
                isWide={isWide}
                colors={colors}
              />
            ))}

            {/* CREDIT ROLL */}
            <Reveal style={{ marginTop: 36, marginBottom: 64 }} duration={1800}>
              <View
                className="items-center rounded-[30px] border px-6"
                style={{
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  paddingVertical: isWide ? 64 : 48,
                }}
              >
                <Stagger index={0}>
                  <Text
                    className="text-[10px] font-extrabold tracking-[4px]"
                    style={{ color: colors.accent }}
                  >
                    A CINELOGUE PRODUCTION
                  </Text>
                </Stagger>

                <Stagger index={1}>
                  <Text
                    className="mt-6 text-[10px] font-bold tracking-[3px]"
                    style={{ color: colors.muted, opacity: 0.6 }}
                  >
                    CREATED BY
                  </Text>
                </Stagger>

                {CREATORS.map((c, i) => (
                  <Stagger key={c.name} index={i + 2} from="scale">
                    <Text
                      className="mt-4 text-center font-black tracking-[-1px]"
                      style={{
                        color: colors.text,
                        fontSize: isWide ? 40 : 28,
                      }}
                    >
                      {c.name}
                    </Text>
                  </Stagger>
                ))}

                <Stagger index={5}>
                  <View
                    className="my-8 h-[1px] w-24"
                    style={{ backgroundColor: colors.accent }}
                  />
                  <Text
                    className="text-center text-2xl font-black tracking-tight"
                    style={{ color: colors.text }}
                  >
                    The credits never really roll.
                  </Text>
                  <Text
                    className="mt-3 text-center text-sm leading-6"
                    style={{ color: colors.muted }}
                  >
                    There is always another story waiting to be discovered.
                  </Text>
                </Stagger>
              </View>
            </Reveal>

            {/* FOOTER */}
            <Reveal duration={1600}>
              <View
                className="items-center border-t pt-12"
                style={{ borderColor: colors.border }}
              >
                <Stagger index={0} from="scale" style={{ width: '100%' }}>
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    className="text-center font-black"
                    style={{
                      color: colors.accent,
                      fontSize: isWide ? 96 : 52,
                      letterSpacing: isWide ? 10 : 5,
                    }}
                  >
                    CINELOGUE
                  </Text>
                </Stagger>

                <Stagger index={1}>
                  <Text
                    className="mt-3 text-center text-xs"
                    style={{ color: colors.muted }}
                  >
                    Made for the love of stories.
                  </Text>
                </Stagger>

                <Stagger index={2}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Back to top"
                    onPress={() =>
                      scrollRef.current?.scrollTo({ y: 0, animated: true })
                    }
                    className="mt-8 flex-row items-center gap-2 rounded-full border px-5 py-3"
                    style={{
                      borderColor: colors.border,
                      backgroundColor: colors.surface,
                    }}
                  >
                    <Text
                      className="text-[10px] font-black tracking-[2.5px]"
                      style={{ color: colors.text }}
                    >
                      BACK TO TOP
                    </Text>
                    <Text style={{ color: colors.accent }} className="text-base">
                      ↑
                    </Text>
                  </Pressable>
                </Stagger>

                <Stagger index={3}>
                  <Text
                    className="mt-8 text-center text-[10px] tracking-[1px]"
                    style={{ color: colors.muted, opacity: 0.7 }}
                  >
                    An independent cinematic experience
                  </Text>
                  <Text
                    className="mt-1 text-center text-[10px] tracking-[1px]"
                    style={{ color: colors.muted, opacity: 0.5 }}
                  >
                    © 2026 CineLogue. All rights reserved.
                  </Text>
                </Stagger>

                {/* Hidden FL easter egg */}
                <Pressable
                  accessibilityLabel="CineLogue credits"
                  onPress={() => {}}
                  hitSlop={8}
                  className="mt-5"
                >
                  <Text
                    className="text-[8px] font-medium tracking-[2px]"
                    style={{ color: colors.muted, opacity: 0.45 }}
                  >
                    FL
                  </Text>
                </Pressable>
              </View>
            </Reveal>
          </Animated.ScrollView>
        </View>
      </ScrollCtx.Provider>
    </Screen>
  );
}