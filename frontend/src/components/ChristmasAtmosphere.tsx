import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Ellipse, Line, Path, Polygon, Rect } from 'react-native-svg';
import { useReducedMotionPref } from '@/hooks/useReducedMotionPref';

const FLAKE_COUNT = 24;

function ChristmasGarland() {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 54, opacity: 0.72 }}>
      <Svg width="100%" height={54} viewBox="0 0 390 54" preserveAspectRatio="none">
        <Path d="M-8 0 Q45 58 100 17 T205 17 T310 17 T398 0" stroke="#315C43" strokeWidth={5} fill="none" />
        <Path d="M-8 0 Q45 58 100 17 T205 17 T310 17 T398 0" stroke="#6F8B58" strokeWidth={1.2} fill="none" />
        {Array.from({ length: 14 }, (_, i) => {
          const x = 8 + i * 29;
          const y = 8 + Math.sin(i * 0.78) * 16;
          const colors = ['#E6C879', '#B9434D', '#E8E2D0', '#638D62'];
          return (
            <React.Fragment key={i}>
              <Line x1={x} y1={y - 8} x2={x} y2={y - 3} stroke="#B9A46A" strokeWidth={1} />
              <Circle cx={x} cy={y} r={3.2} fill={colors[i % colors.length]} />
              <Circle cx={x - 1} cy={y - 1} r={0.9} fill="#FFF5D7" opacity={0.8} />
            </React.Fragment>
          );
        })}
      </Svg>
    </View>
  );
}

function WinterVillage({ width }: { width: number }) {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 64, height: 174, opacity: 0.38 }}>
      <Svg width={width} height={174} viewBox="0 0 390 174" preserveAspectRatio="xMidYMax meet">
        <Circle cx="315" cy="37" r="19" fill="#E8D8AE" opacity={0.75} />
        <Circle cx="322" cy="31" r="18" fill="#17251F" />
        {[[24,28],[72,16],[128,39],[205,20],[258,49],[365,18]].map(([x,y],i)=>(
          <React.Fragment key={i}>
            <Circle cx={x} cy={y} r="1.4" fill="#FFF8E8" />
            <Line x1={x-4} y1={y} x2={x+4} y2={y} stroke="#FFF8E8" strokeWidth={0.7} />
            <Line x1={x} y1={y-4} x2={x} y2={y+4} stroke="#FFF8E8" strokeWidth={0.7} />
          </React.Fragment>
        ))}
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
        <Path d="M149 105 Q166 115 183 105" stroke="#E7E6D8" strokeWidth={1.6} fill="none" />
        <Rect x="25" y="135" width="26" height="22" rx="2" fill="#A93643" />
        <Rect x="35" y="135" width="6" height="22" fill="#E8C879" />
        <Rect x="21" y="130" width="34" height="6" rx="2" fill="#D9B86C" />
        <Path d="M38 130 C25 118 22 130 38 132 C54 118 52 130 38 132" stroke="#E8C879" strokeWidth={2} fill="none" />
        <Rect x="306" y="141" width="31" height="17" rx="2" fill="#B88B4D" />
        <Rect x="318" y="141" width="6" height="17" fill="#F0E6CF" />
        <Rect x="302" y="136" width="39" height="5" rx="2" fill="#E6C879" />
        <Path d="M321 136 C307 124 306 137 321 138 C336 124 335 137 321 138" stroke="#E6C879" strokeWidth={2} fill="none" />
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
      flakes.forEach((flake) => flake.setValue(0.35));
      return;
    }
    const animations = flakes.map((progress, index) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay((index * 410) % 5200),
          Animated.timing(progress, { toValue: 1, duration: 9500 + (index % 6) * 1300, useNativeDriver: true }),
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
        const size = 2 + (index % 3) * 1.2;
        const left = ((index * 61 + 13) % 100) / 100 * width;
        const drift = Math.sin(index * 1.43) * 24;
        return (
          <Animated.View
            key={index}
            style={{
              position: 'absolute', left, top: 0, width: size, height: size,
              borderRadius: size, backgroundColor: '#FFFDF5',
              opacity: 0.22 + (index % 4) * 0.09,
              transform: [
                { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [-12, height + 16] }) },
                { translateX: progress.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, drift, -drift * 0.35] }) },
              ],
            }}
          />
        );
      })}
      <WinterVillage width={width} />
    </View>
  );
}
