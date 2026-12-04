import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { useReducedMotionPref } from '@/hooks/useReducedMotionPref';

const FLAKE_COUNT = 42;

function ChristmasGarland() {
  const lights = Array.from({ length: 9 }, (_, i) => ({
    x: 18 + i * 44,
    y: 17 + Math.sin((i / 8) * Math.PI) * 8,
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
        height: 38,
        opacity: 0.9,
      }}
    >
      <Svg width="100%" height={38} viewBox="0 0 390 38" preserveAspectRatio="none">
        {/* Fine festive wire instead of a heavy illustrated garland */}
        <Path
          d="M0 2 C72 5 112 17 195 17 C278 17 318 5 390 2"
          stroke="#B99A5C"
          strokeWidth={0.8}
          fill="none"
          opacity={0.8}
        />

        {/* Small warm bulbs with a restrained glass-like glow */}
        {lights.map((light, i) => (
          <React.Fragment key={i}>
            <Line
              x1={light.x}
              y1={2 + Math.sin((i / 8) * Math.PI) * 1.5}
              x2={light.x}
              y2={light.y - 3}
              stroke="#B99A5C"
              strokeWidth={0.8}
            />
            <Circle
              cx={light.x}
              cy={light.y}
              r={5}
              fill={light.color}
              opacity={0.12}
            />
            <Circle
              cx={light.x}
              cy={light.y}
              r={2.25}
              fill={light.color}
              stroke="#F5E7C3"
              strokeWidth={0.55}
            />
            <Circle
              cx={light.x - 0.65}
              cy={light.y - 0.75}
              r={0.6}
              fill="#FFFFFF"
              opacity={0.9}
            />
          </React.Fragment>
        ))}

        {/* Minimal pine sprigs tucked into the two top corners */}
        <Path
          d="M0 3 Q13 10 27 20 M4 6 L2 14 M9 9 L7 18 M14 12 L13 21 M19 15 L20 23 M24 18 L28 25"
          stroke="#47734D"
          strokeWidth={1.15}
          strokeLinecap="round"
          fill="none"
        />
        <Path
          d="M390 3 Q377 10 363 20 M386 6 L388 14 M381 9 L383 18 M376 12 L377 21 M371 15 L370 23 M366 18 L362 25"
          stroke="#47734D"
          strokeWidth={1.15}
          strokeLinecap="round"
          fill="none"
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
    <View pointerEvents="none" style={[StyleSheet.absoluteFillObject, { zIndex: 20 }]}>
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
    </View>
  );
}
