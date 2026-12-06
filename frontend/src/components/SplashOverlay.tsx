
import React, { useEffect, useMemo, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from './AppText';
import { LogoMark, Wordmark } from './Logo';
import { BRAND } from '@/config/brand';
import { MOTION } from '@/constants/motion';
import { SPACING } from '@/constants/layout';
import { useReducedMotionPref } from '@/hooks/useReducedMotionPref';
import { useTheme } from '@/styles/ThemeProvider';

/** How long the splash stays before it closes itself. Tap always skips. */
const TOTAL_MS = 8000;

const STAGE = 280;
const PROGRESS_W = 120;

function useFade(v: SharedValue<number>, reduce: boolean) {
  return useAnimatedStyle(() => ({
    opacity: v.value,
    transform: [{ translateY: reduce ? 0 : (1 - v.value) * 10 }],
  }));
}

/** Position a dot of diameter d on a circle of radius r, at `deg` from 12 o'clock. */
function polar(size: number, r: number, deg: number, d: number) {
  const a = (deg * Math.PI) / 180;
  return {
    position: 'absolute' as const,
    left: size / 2 + r * Math.sin(a) - d / 2,
    top: size / 2 - r * Math.cos(a) - d / 2,
    width: d,
    height: d,
    borderRadius: d / 2,
  };
}

/** A square that spins forever. Children are placed with polar(). */
function Orbit({
  size,
  duration,
  reverse,
  reduce,
  children,
}: {
  size: number;
  duration: number;
  reverse?: boolean;
  reduce: boolean;
  children: React.ReactNode;
}) {
  const t = useSharedValue(0);

  useEffect(() => {
    if (reduce) return;
    t.value = withRepeat(
      withTiming(1, { duration, easing: Easing.linear }),
      -1,
      false,
    );
  }, [t, duration, reduce]);

  const style = useAnimatedStyle(() => ({
    transform: [{ rotate: `${(reverse ? -1 : 1) * t.value * 360}deg` }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: 'absolute', width: size, height: size }, style]}
    >
      {children}
    </Animated.View>
  );
}

/** A ring that swells outward and fades, like a projector pulse. */
function Ripple({
  color,
  delay,
  reduce,
}: {
  color: string;
  delay: number;
  reduce: boolean;
}) {
  const t = useSharedValue(0);

  useEffect(() => {
    if (reduce) return;
    t.value = withDelay(
      delay,
      withRepeat(
        withTiming(1, {
          duration: 3600,
          easing: Easing.out(Easing.quad),
        }),
        -1,
        false,
      ),
    );
  }, [t, delay, reduce]);

  const style = useAnimatedStyle(() => ({
    opacity: interpolate(t.value, [0, 0.15, 1], [0, 0.35, 0]),
    transform: [{ scale: interpolate(t.value, [0, 1], [0.7, 1.55]) }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          width: 200,
          height: 200,
          borderRadius: 100,
          borderWidth: 1.5,
          borderColor: color,
        },
        style,
      ]}
    />
  );
}

type Mote = {
  left: number;
  top: number;
  size: number;
  delay: number;
  duration: number;
};

const MOTES: Mote[] = [
  { left: 8, top: 82, size: 3, delay: 0, duration: 6800 },
  { left: 18, top: 60, size: 2, delay: 1200, duration: 7600 },
  { left: 27, top: 90, size: 4, delay: 2400, duration: 8200 },
  { left: 36, top: 70, size: 2, delay: 600, duration: 7000 },
  { left: 46, top: 95, size: 3, delay: 3000, duration: 8600 },
  { left: 55, top: 66, size: 2, delay: 1800, duration: 7400 },
  { left: 63, top: 88, size: 4, delay: 400, duration: 8000 },
  { left: 72, top: 74, size: 2, delay: 2600, duration: 7200 },
  { left: 81, top: 92, size: 3, delay: 1000, duration: 8400 },
  { left: 90, top: 64, size: 2, delay: 3400, duration: 7800 },
  { left: 13, top: 38, size: 2, delay: 2000, duration: 9000 },
  { left: 40, top: 30, size: 3, delay: 3800, duration: 9200 },
  { left: 68, top: 36, size: 2, delay: 1500, duration: 8800 },
  { left: 86, top: 44, size: 3, delay: 2900, duration: 9400 },
];

/** Embers drifting up the screen. */
function Ember({ mote, color }: { mote: Mote; color: string }) {
  const t = useSharedValue(0);

  useEffect(() => {
    t.value = withDelay(
      mote.delay,
      withRepeat(
        withTiming(1, {
          duration: mote.duration,
          easing: Easing.linear,
        }),
        -1,
        false,
      ),
    );
  }, [t, mote.delay, mote.duration]);

  const style = useAnimatedStyle(() => ({
    opacity: interpolate(t.value, [0, 0.2, 0.8, 1], [0, 0.65, 0.65, 0]),
    transform: [
      { translateY: interpolate(t.value, [0, 1], [0, -170]) },
      { translateX: Math.sin(t.value * Math.PI * 2) * 10 },
    ],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          left: `${mote.left}%`,
          top: `${mote.top}%`,
          width: mote.size,
          height: mote.size,
          borderRadius: mote.size,
          backgroundColor: color,
        },
        style,
      ]}
    />
  );
}

/** Cinematic splash overlay. Tap to skip. */
export function SplashOverlay({ onDone }: { onDone: () => void }) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const reduce = useReducedMotionPref();

  const accent = theme.colors.accent;
  const isDark = theme.isDark;

  const glow = useSharedValue(0);
  const breathe = useSharedValue(0);
  const rings = useSharedValue(0);
  const logo = useSharedValue(0);
  const word = useSharedValue(0);
  const line1 = useSharedValue(0);
  const line2 = useSharedValue(0);
  const hint = useSharedValue(0);
  const progress = useSharedValue(0);
  const out = useSharedValue(1);

  const doneRef = useRef(false);
  const doneTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const finish = () => {
    if (doneRef.current) return;

    doneRef.current = true;
    out.value = withTiming(0, { duration: MOTION.base });
    doneTimer.current = setTimeout(onDone, MOTION.base);
  };

  useEffect(() => {
    const e = Easing.out(Easing.cubic);

    glow.value = withTiming(1, { duration: 1400, easing: e });

    breathe.value = withDelay(
      1200,
      withRepeat(
        withSequence(
          withTiming(1, {
            duration: 2400,
            easing: Easing.inOut(Easing.sin),
          }),
          withTiming(0, {
            duration: 2400,
            easing: Easing.inOut(Easing.sin),
          }),
        ),
        -1,
        false,
      ),
    );

    rings.value = withDelay(300, withTiming(1, { duration: 1200, easing: e }));
    logo.value = withDelay(
      500,
      withTiming(1, { duration: MOTION.splashReveal, easing: e }),
    );

    // Wordmark reveal
    word.value = withDelay(
      1000,
      withTiming(1, { duration: 900 }),
    );

    // Give both tagline lines enough time to appear and be read.
    line1.value = withDelay(
      2600,
      withTiming(1, { duration: 1000, easing: e }),
    );

    line2.value = withDelay(
      3800,
      withTiming(1, { duration: 1000, easing: e }),
    );

    hint.value = withDelay(2500, withTiming(1, { duration: 600 }));

    progress.value = withTiming(1, {
      duration: TOTAL_MS,
      easing: Easing.linear,
    });

    const t = setTimeout(finish, TOTAL_MS);

    return () => {
      clearTimeout(t);
      if (doneTimer.current) clearTimeout(doneTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const root = useAnimatedStyle(() => ({
    opacity: out.value,
    transform: [{ scale: reduce ? 1 : 1 + (1 - out.value) * 0.04 }],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glow.value * interpolate(breathe.value, [0, 1], [0.7, 1]),
    transform: [
      {
        scale:
          (0.7 + glow.value * 0.3) *
          interpolate(breathe.value, [0, 1], [1, 1.08]),
      },
    ],
  }));

  const ringsStyle = useAnimatedStyle(() => ({
    opacity: rings.value,
  }));

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logo.value,
    transform: [{ scale: reduce ? 1 : 0.8 + logo.value * 0.2 }],
  }));

  const wordStyle = useFade(word, reduce);
  const l1 = useFade(line1, reduce);
  const l2 = useFade(line2, reduce);

  const hintStyle = useAnimatedStyle(() => ({
    opacity: hint.value * 0.7,
  }));

  const barStyle = useAnimatedStyle(() => ({
    width: progress.value * PROGRESS_W,
  }));

  // Comet: a bright head with a fading tail, all riding one orbit.
  const comet = useMemo(
    () =>
      Array.from({ length: 10 }, (_, i) => ({
        deg: -i * 7,
        d: Math.max(2.5, 8 - i * 0.6),
        opacity: Math.max(0.08, 1 - i * 0.1),
      })),
    [],
  );

  // Film-reel ticks on the slow outer ring.
  const ticks = useMemo(
    () => Array.from({ length: 24 }, (_, i) => i * 15),
    [],
  );

  const bgTint = accent + (isDark ? '1A' : '22');

  return (
    <Animated.View
      style={[
        StyleSheet.absoluteFill,
        { backgroundColor: theme.colors.background },
        root,
      ]}
    >
      {/* Soft accent wash, top to bottom */}
      <LinearGradient
        pointerEvents="none"
        colors={[
          theme.colors.background,
          bgTint,
          theme.colors.background,
        ]}
        locations={[0, 0.5, 1]}
        style={StyleSheet.absoluteFill}
      />

      {!reduce ? (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          {MOTES.map((m, i) => (
            <Ember key={i} mote={m} color={accent} />
          ))}
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Skip intro"
        onPress={finish}
        style={styles.fill}
      >
        {/* Logo stage */}
        <View
          style={{
            width: STAGE,
            height: STAGE,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Animated.View
            pointerEvents="none"
            style={[
              {
                position: 'absolute',
                width: 300,
                height: 300,
                borderRadius: 150,
                backgroundColor: accent + (isDark ? '2E' : '38'),
              },
              glowStyle,
            ]}
          />

          <Animated.View
            pointerEvents="none"
            style={[
              {
                position: 'absolute',
                width: 170,
                height: 170,
                borderRadius: 85,
                backgroundColor: accent + (isDark ? '33' : '3D'),
              },
              glowStyle,
            ]}
          />

          <Animated.View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              styles.center,
              ringsStyle,
            ]}
          >
            {!reduce ? (
              <>
                <Ripple color={accent} delay={0} reduce={reduce} />
                <Ripple color={accent} delay={1800} reduce={reduce} />
              </>
            ) : null}

            {/* Slow outer film-reel ring */}
            <Orbit
              size={STAGE}
              duration={26000}
              reverse
              reduce={reduce}
            >
              {ticks.map((deg) => (
                <View
                  key={deg}
                  style={[
                    polar(
                      STAGE,
                      STAGE / 2 - 4,
                      deg,
                      deg % 45 === 0 ? 5 : 3,
                    ),
                    {
                      backgroundColor: accent,
                      opacity: deg % 45 === 0 ? 0.6 : 0.28,
                    },
                  ]}
                />
              ))}
            </Orbit>

            {/* Thin guide ring */}
            <View
              style={{
                position: 'absolute',
                width: 208,
                height: 208,
                borderRadius: 104,
                borderWidth: 1,
                borderColor: accent + '33',
              }}
            />

            {/* Comet */}
            <Orbit size={208} duration={5200} reduce={reduce}>
              {comet.map((c, i) => (
                <View
                  key={i}
                  style={[
                    polar(208, 104, c.deg, c.d),
                    {
                      backgroundColor: accent,
                      opacity: c.opacity,
                      ...(i === 0
                        ? {
                            shadowColor: accent,
                            shadowOpacity: 0.9,
                            shadowRadius: 8,
                            shadowOffset: { width: 0, height: 0 },
                            elevation: 6,
                          }
                        : null),
                    },
                  ]}
                />
              ))}
            </Orbit>
          </Animated.View>

          <Animated.View style={logoStyle}>
            <LogoMark size={88} />
          </Animated.View>
        </View>

        {/* Wordmark and brand tagline */}
        <Animated.View
          style={[
            {
              marginTop: SPACING.lg,
              alignItems: 'center',
              gap: SPACING.xs,
            },
            wordStyle,
          ]}
        >
          <Wordmark size={30} />

          <AppText
            muted
            variant="caption"
            style={{
              letterSpacing: 3,
              textTransform: 'uppercase',
            }}
          >
            {BRAND.tagline}
          </AppText>
        </Animated.View>

        {/* Cinematic tagline typography */}
        <View
          style={{
            marginTop: SPACING.xxl,
            alignItems: 'center',
            paddingHorizontal: SPACING.xl,
            gap: 12,
          }}
        >
          <Animated.View style={l1}>
            <AppText
              style={{
                textAlign: 'center',
                fontSize: 17,
                fontWeight: '500',
                letterSpacing: 0.3,
                lineHeight: 26,
              }}
            >
              {BRAND.splashLines[0]}
            </AppText>
          </Animated.View>

          <Animated.View style={l2}>
            <AppText
              muted
              style={{
                textAlign: 'center',
                fontSize: 15,
                fontWeight: '400',
                letterSpacing: 0.5,
                lineHeight: 24,
              }}
            >
              {BRAND.splashLines[1]}
            </AppText>
          </Animated.View>
        </View>
      </Pressable>

      {/* Progress hairline + skip hint */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: insets.bottom + SPACING.xl,
          alignItems: 'center',
          gap: SPACING.sm,
        }}
      >
        <View
          style={{
            width: PROGRESS_W,
            height: 2,
            borderRadius: 1,
            backgroundColor: accent + '2A',
            overflow: 'hidden',
          }}
        >
          <Animated.View
            style={[
              {
                height: 2,
                backgroundColor: accent,
              },
              barStyle,
            ]}
          />
        </View>

        <Animated.View style={hintStyle}>
          <AppText
            muted
            variant="caption"
            style={{
              letterSpacing: 2.4,
            }}
          >
            TAP TO SKIP
          </AppText>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
