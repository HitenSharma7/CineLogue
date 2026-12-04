import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Ellipse, Line, Path, Polygon, Rect } from 'react-native-svg';
import { useReducedMotionPref } from '@/hooks/useReducedMotionPref';

const FLAKE_COUNT = 64;

function ChristmasGarland() {
  const ornaments = Array.from({ length: 17 }, (_, i) => ({
    x: 8 + i * 23,
    y: 25 + Math.sin(i * 0.58) * 13,
    color: ['#D9B65F', '#B93443', '#E9E2CE', '#6E9A68'][i % 4],
  }));

  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 104, opacity: 0.98 }}>
      <Svg width="100%" height={104} viewBox="0 0 390 104" preserveAspectRatio="none">
        <Path d="M-15 5 Q45 90 105 35 T225 35 T345 35 T405 5" stroke="#0A281B" strokeWidth={15} fill="none" />
        <Path d="M-15 5 Q45 90 105 35 T225 35 T345 35 T405 5" stroke="#326441" strokeWidth={7} fill="none" />
        <Path d="M-15 5 Q45 90 105 35 T225 35 T345 35 T405 5" stroke="#78945A" strokeWidth={1.5} fill="none" />
        {Array.from({ length: 34 }, (_, i) => {
          const x = -4 + i * 12;
          const y = 11 + Math.sin(i * 0.46) * 27;
          const direction = i % 2 === 0 ? 1 : -1;
          return (
            <React.Fragment key={i}>
              <Path d={`M${x} ${y} q${direction * 8} ${-10} ${direction * 12} ${-13} q${-direction * 4} 10 ${-12} 13`} fill="#39764B" stroke="#1D4C30" strokeWidth={0.7} />
              <Path d={`M${x} ${y} q${direction * 8} 9 ${direction * 12} 12 q${-direction * 4} -9 ${-12} -12`} fill="#285D3B" stroke="#1D4C30" strokeWidth={0.7} />
            </React.Fragment>
          );
        })}
        {ornaments.map((item, i) => (
          <React.Fragment key={i}>
            <Line x1={item.x} y1={item.y - 14} x2={item.x} y2={item.y - 4} stroke="#C7AD70" strokeWidth={1} />
            <Circle cx={item.x} cy={item.y} r={i % 3 === 0 ? 4.2 : 3.1} fill={item.color} stroke="#E6D4A5" strokeWidth={0.7} />
            <Circle cx={item.x - 1} cy={item.y - 1.2} r={1} fill="#FFF7E1" opacity={0.9} />
          </React.Fragment>
        ))}
        <Path d="M184 51 C163 30 154 47 184 57 C214 30 205 47 184 57" stroke="#B52D3D" strokeWidth={5} fill="none" />
        <Circle cx="184" cy="54" r="4" fill="#E5C77D" />
        <Path d="M-2 91 Q18 74 36 91 M354 91 Q372 74 392 91" stroke="#D9BD78" strokeWidth={2} fill="none" />
      </Svg>
    </View>
  );
}

function WinterVillage({ width }: { width: number }) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 58, height: 174, opacity: 0.34 }}>
      <Svg width={width} height={174} viewBox="0 0 390 174" preserveAspectRatio="xMidYMax meet">
        <Circle cx="315" cy="37" r="19" fill="#E8D8AE" opacity={0.75} />
        <Circle cx="322" cy="31" r="18" fill="#081A14" />
        <Path d="M0 142 Q72 116 145 143 T290 138 T390 137 L390 174 L0 174Z" fill="#DCE6D8" opacity={0.8} />
        <Path d="M0 155 Q92 136 178 157 T390 151 L390 174 L0 174Z" fill="#F4F0E4" opacity={0.55} />
        <Polygon points="204,103 249,65 294,103" fill="#59333A" />
        <Polygon points="198,103 249,58 300,103 290,101 249,70 207,105" fill="#E7E5D8" />
        <Rect x="211" y="101" width="77" height="47" rx="2" fill="#7D4B43" />
        <Rect x="242" y="116" width="17" height="32" rx="1" fill="#3D2928" />
        <Circle cx="255" cy="132" r="1.4" fill="#E8C879" />
        <Rect x="220" y="111" width="13" height="14" rx="1" fill="#E9C77C" />
        <Line x1="226.5" y1="111" x2="226.5" y2="125" stroke="#6B493A" strokeWidth={1.5} />
        <Line x1="220" y1="118" x2="233" y2="118" stroke="#6B493A" strokeWidth={1.5} />
        <Rect x="269" y="111" width="12" height="14" rx="1" fill="#E9C77C" />
        <Line x1="275" y1="111" x2="275" y2="125" stroke="#6B493A" strokeWidth={1.5} />
        <Line x1="269" y1="118" x2="281" y2="118" stroke="#6B493A" strokeWidth={1.5} />
        <Rect x="267" y="75" width="9" height="23" fill="#68433A" />
        <Path d="M264 76 Q271 69 279 76" stroke="#F1EEE4" strokeWidth={4} fill="none" />
        <Polygon points="85,35 61,78 109,78" fill="#286342" />
        <Polygon points="85,55 52,106 118,106" fill="#1F5639" />
        <Polygon points="85,79 43,132 127,132" fill="#17472F" />
        <Path d="M59 79 Q85 91 111 79 M50 108 Q85 121 120 108" stroke="#E8E8D9" strokeWidth={2.2} fill="none" />
        <Rect x="80" y="128" width="10" height="18" fill="#654638" />
        <Circle cx="75" cy="75" r="3" fill="#C64A53" />
        <Circle cx="96" cy="96" r="3" fill="#E7C879" />
        <Circle cx="72" cy="111" r="3" fill="#EDE9D8" />
        <Circle cx="103" cy="119" r="3" fill="#C64A53" />
        <Circle cx="85" cy="31" r="4" fill="#E7C879" />
        <Polygon points="166,76 149,105 183,105" fill="#2D6947" />
        <Polygon points="166,93 143,129 189,129" fill="#1D5137" />
        <Rect x="163" y="127" width="6" height="15" fill="#654638" />
        <Rect x="25" y="135" width="26" height="22" rx="2" fill="#A93643" />
        <Rect x="35" y="135" width="6" height="22" fill="#E8C879" />
        <Rect x="21" y="130" width="34" height="6" rx="2" fill="#D9B86C" />
        <Rect x="306" y="141" width="31" height="17" rx="2" fill="#B88B4D" />
        <Rect x="318" y="141" width="6" height="17" fill="#F0E6CF" />
        <Rect x="302" y="136" width="39" height="5" rx="2" fill="#E6C879" />
        <Ellipse cx="194" cy="151" rx="11" ry="3" fill="#FFFFFF" opacity={0.45} />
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
              opacity: 0.22 + (index % 5) * 0.1,
              transform: [
                { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [-14, height + 18] }) },
                { translateX: progress.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, drift, -drift * 0.4] }) },
              ],
            }}
          />
        );
      })}
      <WinterVillage width={width} />
    </View>
  );
}
