import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Line, Polygon, Rect } from 'react-native-svg';

const FLAKE_COUNT = 16;

export function ChristmasAtmosphere() {
  const { width, height } = useWindowDimensions();
  const flakes = useRef(
    Array.from({ length: FLAKE_COUNT }, () => new Animated.Value(0)),
  ).current;

  useEffect(() => {
    const animations = flakes.map((progress, index) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay((index * 430) % 4200),
          Animated.timing(progress, {
            toValue: 1,
            duration: 8500 + (index % 6) * 1250,
            useNativeDriver: true,
          }),
          Animated.timing(progress, {
            toValue: 0,
            duration: 1,
            useNativeDriver: true,
          }),
        ]),
      ),
    );
    animations.forEach((animation) => animation.start());
    return () => animations.forEach((animation) => animation.stop());
  }, [flakes]);

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFillObject, { zIndex: 20 }]}>
      {flakes.map((progress, index) => {
        const size = 2 + (index % 3) * 1.15;
        const left = ((index * 67 + 19) % 100) / 100 * width;
        const drift = Math.sin(index * 1.7) * 22;
        return (
          <Animated.View
            key={index}
            style={{
              position: 'absolute',
              left,
              top: 0,
              width: size,
              height: size,
              borderRadius: size,
              backgroundColor: '#F7FBFF',
              opacity: 0.24 + (index % 4) * 0.1,
              transform: [
                { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [-18, height + 22] }) },
                { translateX: progress.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, drift, drift * -0.35] }) },
              ],
            }}
          />
        );
      })}

      <View style={{ position: 'absolute', right: 7, bottom: 76, opacity: 0.2 }}>
        <Svg width={92} height={124} viewBox="0 0 92 124">
          <Circle cx="45" cy="8" r="3" fill="#E7C77D" />
          <Polygon points="45,14 23,49 67,49" fill="#2D8054" />
          <Polygon points="45,34 14,76 76,76" fill="#216443" />
          <Polygon points="45,54 7,101 83,101" fill="#174D35" />
          <Rect x="40" y="99" width="10" height="16" rx="2" fill="#80543A" />
          <Circle cx="34" cy="43" r="2.3" fill="#D84A50" />
          <Circle cx="54" cy="57" r="2.3" fill="#E4C77C" />
          <Circle cx="29" cy="76" r="2.3" fill="#E8F0E8" />
          <Circle cx="61" cy="83" r="2.3" fill="#D84A50" />
          <Rect x="8" y="105" width="23" height="16" rx="2" fill="#A92E38" />
          <Rect x="17" y="105" width="4" height="16" fill="#E7C77D" />
          <Rect x="58" y="109" width="25" height="12" rx="2" fill="#C69B51" />
          <Rect x="68" y="109" width="4" height="12" fill="#F2E5C7" />
          <Line x1="19" y1="105" x2="19" y2="100" stroke="#E7C77D" strokeWidth="2" />
          <Line x1="70" y1="109" x2="70" y2="104" stroke="#F2E5C7" strokeWidth="2" />
        </Svg>
      </View>
    </View>
  );
}
