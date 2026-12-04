import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Ellipse, Line, Path, Polygon, Rect } from 'react-native-svg';
import { useReducedMotionPref } from '@/hooks/useReducedMotionPref';

const FLAKE_COUNT = 42;

function ChristmasGarland() {
  const ornaments = Array.from({ length: 11 }, (_, i) => ({
    x: 14 + i * 36,
    y: 16 + Math.sin(i * 0.72) * 5,
    color: ['#D9B65F', '#B93443', '#E9E2CE'][i % 3],
  }));

  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 48,
        opacity: 0.78,
      }}
    >
      <Svg width="100%" height={48} viewBox="0 0 390 48" preserveAspectRatio="none">
        <Path
          d="M-10 2 Q48 42 105 18 T220 18 T335 18 T400 2"
          stroke="#0A281B"
          strokeWidth={8}
          fill="none"
        />
        <Path
          d="M-10 2 Q48 42 105 18 T220 18 T335 18 T400 2"
          stroke="#326441"
          strokeWidth={3.5}
          fill="none"
        />
        {Array.from({ length: 22 }, (_, i) => {
          const x = 2 + i * 18;
          const y = 8 + Math.sin(i * 0.62) * 12;
          const direction = i % 2 === 0 ? 1 : -1;
          return (
            <Path
              key={i}
              d={`M${x} ${y} q${direction * 5} -5 ${direction * 9} -7 q${-direction * 3} 6 -9 7`}
              fill="#39764B"
              stroke="#1D4C30"
              strokeWidth={0.45}
            />
          );
        })}
        {ornaments.map((item, i) => (
          <React.Fragment key={i}>
            <Line x1={item.x} y1={item.y - 8} x2={item.x} y2={item.y - 2} stroke="#C7AD70" strokeWidth={0.7} />
            <Circle cx={item.x} cy={item.y} r={i % 3 === 0 ? 2.8 : 2.2} fill={item.color} stroke="#E6D4A5" strokeWidth={0.5} />
            <Circle cx={item.x - 0.7} cy={item.y - 0.8} r={0.65} fill="#FFF7E1" opacity={0.85} />
          </React.Fragment>
        ))}
        <Path
          d="M190 25 C180 16 176 23 190 29 C204 16 200 23 190 29"
          stroke="#B52D3D"
          strokeWidth={2.8}
          fill="none"
        />
        <Circle cx="190" cy="27" r="2.1" fill="#E5C77D" />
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
