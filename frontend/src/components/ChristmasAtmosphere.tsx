import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Path, Polygon, Rect } from 'react-native-svg';
import { useReducedMotionPref } from '@/hooks/useReducedMotionPref';

const FLAKE_COUNT = 22;

export function ChristmasAtmosphere() {
  const { width, height } = useWindowDimensions();
  const reduceMotion = useReducedMotionPref();
  const flakes = useRef(
    Array.from({ length: FLAKE_COUNT }, () => new Animated.Value(0)),
  ).current;

  useEffect(() => {
    if (reduceMotion) {
      flakes.forEach((flake) => flake.setValue(0.42));
      return;
    }

    const animations = flakes.map((progress, index) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay((index * 370) % 5000),
          Animated.timing(progress, {
            toValue: 1,
            duration: 9000 + (index % 5) * 1500,
            useNativeDriver: true,
          }),
          Animated.timing(progress, { toValue: 0, duration: 1, useNativeDriver: true }),
        ]),
      ),
    );
    animations.forEach((animation) => animation.start());
    return () => animations.forEach((animation) => animation.stop());
  }, [flakes, reduceMotion]);

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFillObject, { zIndex: 20 }]}>
      {flakes.map((progress, index) => {
        const size = 2 + (index % 3) * 1.1;
        const left = ((index * 61 + 13) % 100) / 100 * width;
        const drift = Math.sin(index * 1.43) * 24;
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
              backgroundColor: '#F8FCFF',
              opacity: 0.22 + (index % 4) * 0.09,
              transform: [
                { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [-12, height + 16] }) },
                { translateX: progress.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, drift, -drift * 0.35] }) },
              ],
            }}
          />
        );
      })}

      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 34, opacity: 0.52 }}>
        <Svg width="100%" height={34} viewBox="0 0 390 34" preserveAspectRatio="none">
          <Path d="M0 0 Q48 34 98 12 T196 12 T294 12 T390 0" stroke="#477B55" strokeWidth={3} fill="none" />
          {Array.from({ length: 13 }, (_, i) => (
            <Circle key={i} cx={15 + i * 30} cy={9 + Math.sin(i * 0.8) * 10} r={3.1}
              fill={['#D9B765', '#B83A45', '#E9EDE2', '#4E9B68'][i % 4]} />
          ))}
        </Svg>
      </View>

      <View style={{ position: 'absolute', right: 2, bottom: 74, opacity: 0.3 }}>
        <Svg width={112} height={150} viewBox="0 0 112 150">
          <Circle cx="56" cy="7" r="4" fill="#E8C96F" />
          <Polygon points="56,13 34,48 78,48" fill="#347B50" />
          <Polygon points="56,34 24,83 88,83" fill="#286A45" />
          <Polygon points="56,58 12,119 100,119" fill="#1B5638" />
          <Path d="M32 46 Q56 62 80 48 M22 82 Q56 99 90 82 M15 111 Q56 130 97 111"
            stroke="#D6BD79" strokeWidth={1.5} fill="none" opacity={0.8} />
          <Circle cx="45" cy="44" r="3" fill="#D64C53" />
          <Circle cx="65" cy="61" r="3" fill="#E7C96F" />
          <Circle cx="36" cy="79" r="3" fill="#E9EFE5" />
          <Circle cx="73" cy="91" r="3" fill="#D64C53" />
          <Circle cx="49" cy="105" r="3" fill="#E7C96F" />
          <Rect x="50" y="117" width="12" height="18" rx="2" fill="#79513A" />
          <Rect x="3" y="126" width="30" height="21" rx="2" fill="#A72E3B" />
          <Rect x="15" y="126" width="6" height="21" fill="#E8CA79" />
          <Rect x="0" y="121" width="36" height="6" rx="2" fill="#D7B96F" />
          <Rect x="76" y="132" width="32" height="15" rx="2" fill="#C39A52" />
          <Rect x="89" y="132" width="5" height="15" fill="#F3E9D2" />
          <Rect x="73" y="127" width="38" height="5" rx="2" fill="#E2C77F" />
          <Path d="M15 121 Q8 112 3 119 M21 121 Q27 112 32 119 M88 127 Q82 119 78 125 M94 127 Q100 119 105 125"
            stroke="#E8CA79" strokeWidth={2} fill="none" />
        </Svg>
      </View>
    </View>
  );
}
