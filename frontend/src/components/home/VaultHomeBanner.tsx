import React, { memo, useEffect } from "react";
import { Pressable, View } from "react-native";
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";

import { AppText } from "@/components/AppText";
import { useReducedMotionPref } from "@/hooks/useReducedMotionPref";
import { useTheme } from "@/styles/ThemeProvider";

const SEVEN = [0, 1, 2, 3, 4, 5, 6];

type VaultHomeBannerProps = {
  onPress: () => void;
};

/** One of seven tiny seals. A soft light travels across them, one by one. */
function Seal({
  index,
  t,
  color,
}: {
  index: number;
  t: SharedValue<number>;
  color: string;
}) {
  const style = useAnimatedStyle(() => {
    const dist = Math.abs(t.value * 8 - 0.5 - index);

    return {
      opacity: 0.22 + 0.78 * Math.max(0, 1 - dist / 1.6),
    };
  });

  return (
    <Animated.View
      style={[
        {
          width: 6,
          height: 6,
          borderRadius: 3,
          backgroundColor: color,
        },
        style,
      ]}
    />
  );
}

function Sigil({
  pulse,
  color,
  isDark,
}: {
  pulse: SharedValue<number>;
  color: string;
  isDark: boolean;
}) {
  const ring = useAnimatedStyle(() => ({
    opacity: interpolate(pulse.value, [0, 1], [0.3, 0.8]),
    transform: [
      {
        scale: interpolate(pulse.value, [0, 1], [1, 1.12]),
      },
    ],
  }));

  const core = useAnimatedStyle(() => ({
    opacity: interpolate(pulse.value, [0, 1], [0.65, 1]),
  }));

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: 64,
        height: 64,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Animated.View
        style={[
          {
            position: "absolute",
            width: 64,
            height: 64,
            borderRadius: 32,
            borderWidth: 1,
            borderColor: color + "66",
          },
          ring,
        ]}
      />

      <Animated.View
        style={[
          {
            width: 44,
            height: 44,
            borderRadius: 22,
            borderWidth: 1,
            borderColor: color + "AA",
            backgroundColor: color + (isDark ? "14" : "1F"),
            alignItems: "center",
            justifyContent: "center",
            shadowColor: color,
            shadowOpacity: isDark ? 0.6 : 0.3,
            shadowRadius: 12,
            shadowOffset: {
              width: 0,
              height: 0,
            },
            elevation: isDark ? 6 : 2,
          },
          core,
        ]}
      >
        <View
          style={{
            width: 10,
            height: 10,
            borderRadius: 5,
            backgroundColor: color,
          }}
        />

        <View
          style={{
            width: 4,
            height: 10,
            marginTop: -2,
            borderBottomLeftRadius: 2,
            borderBottomRightRadius: 2,
            backgroundColor: color,
          }}
        />
      </Animated.View>
    </View>
  );
}

function VaultHomeBannerComponent({
  onPress,
}: VaultHomeBannerProps) {
  const { theme } = useTheme();
  const reduce = useReducedMotionPref();

  const isDark = theme.isDark;
  const accent = theme.colors.accent;

  // Everything below follows the app theme.
  const gradient: [string, string, string] = isDark
    ? ["#13100B", "#08080C", "#0B0A10"]
    : [theme.colors.surfaceElevated, theme.colors.background, theme.colors.surface];
  const titleColor = theme.colors.text;
  const bodyColor = theme.colors.textMuted;
  const borderColor = accent + (isDark ? "55" : "66");
  const glowOuter = accent + (isDark ? "1C" : "26");
  const glowInner = accent + (isDark ? "20" : "2E");
  const glintColor = accent + (isDark ? "40" : "55");

  const pulse = useSharedValue(0);
  const sweep = useSharedValue(0);
  const seals = useSharedValue(0);
  const width = useSharedValue(0);

  useEffect(() => {
    if (reduce) {
      seals.value = 0.5;
      return;
    }

    // Breathing sigil animation
    pulse.value = withRepeat(
      withSequence(
        withTiming(1, {
          duration: 2600,
          easing: Easing.inOut(Easing.sin),
        }),
        withTiming(0, {
          duration: 2600,
          easing: Easing.inOut(Easing.sin),
        })
      ),
      -1,
      false
    );

    // A slow glint across the card every few seconds
    sweep.value = withRepeat(
      withDelay(
        3800,
        withTiming(1, {
          duration: 1700,
          easing: Easing.inOut(Easing.cubic),
        })
      ),
      -1,
      false
    );

    // Sequential seven-seal animation
    seals.value = withRepeat(
      withSequence(
        withTiming(1, {
          duration: 3200,
          easing: Easing.linear,
        }),
        withDelay(
          900,
          withTiming(0, {
            duration: 0,
          })
        )
      ),
      -1,
      false
    );
  }, [reduce, pulse, sweep, seals]);

  const glowStyle = useAnimatedStyle(() => ({
    opacity: interpolate(pulse.value, [0, 1], [0.55, 1]),
  }));

  const sweepStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      sweep.value,
      [0, 0.12, 0.88, 1],
      [0, 1, 1, 0]
    ),
    transform: [
      {
        translateX: interpolate(
          sweep.value,
          [0, 1],
          [-160, width.value + 60]
        ),
      },
      {
        skewX: "-18deg",
      },
    ],
  }));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Enter The Vault. Seven handpicked collections."
      onPress={onPress}
      style={({ pressed }) => ({
        width: "100%",
        transform: [
          {
            scale: pressed ? 0.985 : 1,
          },
        ],
        opacity: pressed ? 0.94 : 1,
      })}
    >
      <View
        onLayout={(e) => {
          width.value = e.nativeEvent.layout.width;
        }}
        style={{
          minHeight: 176,
          borderRadius: 26,
          overflow: "hidden",
          borderWidth: 1,
          borderColor,
          backgroundColor: theme.colors.surfaceElevated,
          shadowColor: accent,
          shadowOpacity: isDark ? 0.28 : 0.16,
          shadowRadius: 22,
          shadowOffset: {
            width: 0,
            height: 8,
          },
          elevation: isDark ? 8 : 4,
        }}
      >
        {/* Background */}
        <LinearGradient
          colors={gradient}
          locations={[0, 0.55, 1]}
          start={{
            x: 0,
            y: 0,
          }}
          end={{
            x: 1,
            y: 1,
          }}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
          }}
        />

        {/* Breathing glow */}
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: "absolute",
              width: 230,
              height: 230,
              borderRadius: 115,
              right: -80,
              top: -90,
              backgroundColor: glowOuter,
            },
            glowStyle,
          ]}
        />

        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: "absolute",
              width: 130,
              height: 130,
              borderRadius: 65,
              right: -30,
              top: -40,
              backgroundColor: glowInner,
            },
            glowStyle,
          ]}
        />

        {/* Thin illuminated top edge */}
        <LinearGradient
          colors={[accent + "00", accent + "CC", accent + "00"]}
          start={{
            x: 0,
            y: 0.5,
          }}
          end={{
            x: 1,
            y: 0.5,
          }}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 1,
          }}
        />

        {/* Main content */}
        <View
          style={{
            flex: 1,
            padding: 22,
            justifyContent: "space-between",
            gap: 16,
          }}
        >
          {/* Header */}
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              gap: 12,
            }}
          >
            <View
              style={{
                flex: 1,
                gap: 6,
              }}
            >
              <AppText
                variant="caption"
                color={accent}
                style={{
                  letterSpacing: 3,
                }}
              >
                CINELOGUE ORIGINALS
              </AppText>

              <AppText
                variant="display"
                color={titleColor}
                style={{
                  letterSpacing: 0.8,
                }}
              >
                The Vault
              </AppText>
            </View>

            <Sigil pulse={pulse} color={accent} isDark={isDark} />
          </View>

          {/* Description */}
          <AppText
            color={bodyColor}
            numberOfLines={2}
            style={{
              lineHeight: 21,
              maxWidth: "88%",
            }}
          >
            Seven sealed worlds, chosen by hand. Only the curious get in.
          </AppText>

          {/* Footer */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <AppText
              variant="caption"
              color={accent}
              style={{
                letterSpacing: 2.4,
              }}
            >
              ENTER THE VAULT  ↗
            </AppText>

            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{
                flexDirection: "row",
                gap: 7,
                alignItems: "center",
              }}
            >
              {SEVEN.map((i) => (
                <Seal
                  key={i}
                  index={i}
                  t={seals}
                  color={accent}
                />
              ))}
            </View>
          </View>
        </View>

        {/* Animated glint */}
        {!reduce ? (
          <Animated.View
            pointerEvents="none"
            style={[
              {
                position: "absolute",
                top: -10,
                bottom: -10,
                left: 0,
                width: 90,
              },
              sweepStyle,
            ]}
          >
            <LinearGradient
              colors={["#FFFFFF00", glintColor, "#FFFFFF00"]}
              start={{
                x: 0,
                y: 0.5,
              }}
              end={{
                x: 1,
                y: 0.5,
              }}
              style={{
                flex: 1,
              }}
            />
          </Animated.View>
        ) : null}
      </View>
    </Pressable>
  );
}

export const VaultHomeBanner = memo(VaultHomeBannerComponent);