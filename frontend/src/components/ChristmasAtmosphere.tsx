import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { useReducedMotionPref } from '@/hooks/useReducedMotionPref';

const FLAKE_COUNT = 42;

function ChristmasGarland() {
  const lights = Array.from({ length: 11 }, (_, i) => ({
    x: 12 + i * 36.6,
    y: 17 + Math.sin((i / 10) * Math.PI) * 8,
    color: ['#F4D58A', '#C94A55', '#E9E4D5'][i % 3],
  }));

  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 42,
        opacity: 0.96,
      }}
    >
      <Svg width="100%" height={42} viewBox="0 0 390 42" preserveAspectRatio="none">
        <Path
          d="M0 2 C72 5 112 18 195 18 C278 18 318 5 390 2"
          stroke="#C5A66A"
          strokeWidth={0.95}
          fill="none"
          opacity={0.9}
        />
        {lights.map((light, i) => (
          <React.Fragment key={i}>
            <Line
              x1={light.x}
              y1={2 + Math.sin((i / 10) * Math.PI) * 1.5}
              x2={light.x}
              y2={light.y - 3}
              stroke="#B99A5C"
              strokeWidth={0.8}
            />
            <Circle cx={light.x} cy={light.y} r={6} fill={light.color} opacity={0.16} />
            <Circle
              cx={light.x}
              cy={light.y}
              r={2.55}
              fill={light.color}
              stroke="#F5E7C3"
              strokeWidth={0.6}
            />
            <Circle cx={light.x - 0.7} cy={light.y - 0.8} r={0.65} fill="#FFFFFF" opacity={0.95} />
          </React.Fragment>
        ))}
        <Path
          d="M0 3 Q13 10 29 22 M3 5 L1 15 M8 8 L5 19 M14 12 L12 23 M20 16 L21 26 M25 19 L30 28 M0 9 L10 14"
          stroke="#47734D"
          strokeWidth={1.35}
          strokeLinecap="round"
          fill="none"
        />
        <Path
          d="M390 3 Q377 10 361 22 M387 5 L389 15 M382 8 L385 19 M376 12 L378 23 M370 16 L369 26 M365 19 L360 28 M390 9 L380 14"
          stroke="#47734D"
          strokeWidth={1.35}
          strokeLinecap="round"
          fill="none"
        />
      </Svg>
    </View>
  );
}

/** Small festive corner details sit over the screen edges, never changing the tab bar itself. */
function ChristmasNavAccent() {
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 4,
        height: 34,
        opacity: 0.72,
      }}
    >
      <Svg width="100%" height={34} viewBox="0 0 390 34" preserveAspectRatio="none">
        <Path
          d="M0 31 Q14 24 27 8 M4 27 L2 17 M9 23 L7 12 M14 19 L15 9 M20 15 L24 7 M25 11 L32 5"
          stroke="#47734D"
          strokeWidth={1.25}
          strokeLinecap="round"
          fill="none"
        />
        <Path
          d="M390 31 Q376 24 363 8 M386 27 L388 17 M381 23 L383 12 M376 19 L375 9 M370 15 L366 7 M365 11 L358 5"
          stroke="#47734D"
          strokeWidth={1.25}
          strokeLinecap="round"
          fill="none"
        />
        <Circle cx={34} cy={8} r={2.1} fill="#E7C879" />
        <Circle cx={356} cy={8} r={2.1} fill="#C94A55" />

        {/* Tiny wrapped presents tucked into the bottom corners */}
        <Path
          d="M12 20 H31 V32 H12 Z M10 17 H33 V21 H10 Z M21.5 17 V32 M21.5 17 C14 17 14 11 18 12 C20 12 21.5 15 21.5 17 C21.5 13 24 10 27 12 C30 14 26 17 21.5 17"
          fill="#B83D49"
          stroke="#E7C879"
          strokeWidth={0.9}
          strokeLinejoin="round"
        />
        <Path
          d="M359 21 H378 V32 H359 Z M357 18 H380 V22 H357 Z M368.5 18 V32 M368.5 18 C361 18 361 12 365 13 C367 13 368.5 16 368.5 18 C368.5 14 371 11 374 13 C377 15 373 18 368.5 18"
          fill="#1F6847"
          stroke="#E7C879"
          strokeWidth={0.9}
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}

export function ChristmasAtmosphere() {
  const { width, height } = useWindowDimensions();
  const reduceMotion = useReducedMotionPref();
  const flakes = useRef(Array.from({ length: FLAKE_COUNT }, () => new Animated.Value(0))).current;

  useEffect(() => {
    if (reduceMotion) {
      flakes.forEach((flake) => flake.setValue(0.38));
      return;
    }
    const animations = flakes.map((progress, index) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay((index * 173) % 6500),
          Animated.timing(progress, { toValue: 1, duration: 10500 + (index % 7) * 1700, useNativeDriver: true }),
          Animated.timing(progress, { toValue: 0, duration: 1, useNativeDriver: true }),
        ]),
      ),
    );
    animations.forEach((animation) => animation.start());
    return () => animations.forEach((animation) => animation.stop());
  }, [flakes, reduceMotion]);

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { zIndex: 20 }]}>
      <ChristmasGarland />
      {flakes.map((progress, index) => {
        const size = 1.8 + (index % 4) * 1.15;
        const left = ((index * 47 + 11) % 100) / 100 * width;
        const drift = Math.sin(index * 1.43) * 30;
        return (
          <Animated.View
            key={index}
            style={{
              position: 'absolute', left, top: 0, width: size, height: size,
              borderRadius: size, backgroundColor: '#FFFDF5',
              opacity: 0.16 + (index % 5) * 0.075,
              transform: [
                { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [-14, height + 18] }) },
                { translateX: progress.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, drift, -drift * 0.4] }) },
              ],
            }}
          />
        );
      })}
      <ChristmasNavAccent />
    </View>
  );
}
