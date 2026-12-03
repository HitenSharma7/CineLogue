import React, { memo, useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { AppText } from "@/components/AppText";
import { Screen } from "@/components/Screen";
import { useReducedMotionPref } from "@/hooks/useReducedMotionPref";
import { getVaultCollections, type VaultCollectionSummary } from "@/services/vaultService";

// The Vault is always dark, whatever the app theme is. Mystery needs shadow.
const VOID = "#07070A";
const GOLD = "#D6B56F";
const IVORY = "#F3EDE2";
const ASH = "#9A9488";
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
const COLLECTION_ACCENTS = ["#A78BFA", "#D6A86A", "#8B9CF6", "#6EC5B8", "#D58AB8", "#C77D67", "#8CA7D8"];

/* ------------------------------------------------------------------ */
/* Floating gold dust                                                  */
/* ------------------------------------------------------------------ */

type Mote = { left: `${number}%`; top: `${number}%`; size: number; delay: number; duration: number };

const DUST: Mote[] = [
  { left: "8%", top: "18%", size: 3, delay: 0, duration: 7200 },
  { left: "22%", top: "64%", size: 2, delay: 1400, duration: 8600 },
  { left: "36%", top: "32%", size: 3, delay: 2600, duration: 9000 },
  { left: "52%", top: "78%", size: 2, delay: 800, duration: 7800 },
  { left: "63%", top: "14%", size: 3, delay: 3200, duration: 8200 },
  { left: "74%", top: "52%", size: 2, delay: 1900, duration: 9400 },
  { left: "86%", top: "28%", size: 3, delay: 500, duration: 7000 },
  { left: "92%", top: "72%", size: 2, delay: 2800, duration: 8800 },
  { left: "14%", top: "86%", size: 2, delay: 3600, duration: 9200 },
  { left: "44%", top: "8%", size: 2, delay: 1100, duration: 8000 },
];

function Dust({ mote }: { mote: Mote }) {
  const t = useSharedValue(0);

  useEffect(() => {
    t.value = withDelay(
      mote.delay,
      withRepeat(withTiming(1, { duration: mote.duration, easing: Easing.linear }), -1, false),
    );
  }, [t, mote.delay, mote.duration]);

  const style = useAnimatedStyle(() => ({
    opacity: interpolate(t.value, [0, 0.2, 0.8, 1], [0, 0.5, 0.5, 0]),
    transform: [{ translateY: interpolate(t.value, [0, 1], [0, -80]) }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: "absolute",
          left: mote.left,
          top: mote.top,
          width: mote.size,
          height: mote.size,
          borderRadius: mote.size,
          backgroundColor: GOLD,
        },
        style,
      ]}
    />
  );
}

function DustLayer() {
  return (
    <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}>
      {DUST.map((mote, i) => (
        <Dust key={i} mote={mote} />
      ))}
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Emblem: a breathing sigil with a keyhole                            */
/* ------------------------------------------------------------------ */

function Emblem({ reduce }: { reduce: boolean }) {
  const pulse = useSharedValue(0);

  useEffect(() => {
    if (reduce) return;
    pulse.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 2600, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
  }, [pulse, reduce]);

  const outer = useAnimatedStyle(() => ({
    opacity: interpolate(pulse.value, [0, 1], [0.35, 0.85]),
    transform: [{ scale: interpolate(pulse.value, [0, 1], [1, 1.1]) }],
  }));
  const inner = useAnimatedStyle(() => ({
    opacity: interpolate(pulse.value, [0, 1], [0.6, 1]),
  }));

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: 92, height: 92, alignItems: "center", justifyContent: "center" }}
    >
      <Animated.View
        style={[
          {
            position: "absolute",
            width: 92,
            height: 92,
            borderRadius: 46,
            borderWidth: 1,
            borderColor: GOLD + "66",
          },
          outer,
        ]}
      />
      <Animated.View
        style={[
          {
            width: 64,
            height: 64,
            borderRadius: 32,
            borderWidth: 1,
            borderColor: GOLD + "AA",
            backgroundColor: GOLD + "12",
            alignItems: "center",
            justifyContent: "center",
            shadowColor: GOLD,
            shadowOpacity: 0.6,
            shadowRadius: 16,
            shadowOffset: { width: 0, height: 0 },
            elevation: 8,
          },
          inner,
        ]}
      >
        {/* keyhole */}
        <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: GOLD }} />
        <View
          style={{
            width: 6,
            height: 14,
            marginTop: -2,
            borderBottomLeftRadius: 3,
            borderBottomRightRadius: 3,
            backgroundColor: GOLD,
          }}
        />
      </Animated.View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* One sealed door                                                     */
/* ------------------------------------------------------------------ */

type DoorProps = {
  item: VaultCollectionSummary;
  index: number;
  accent: string;
  reduce: boolean;
  onOpen: (slug: string) => void;
};

const Door = memo(function Door({ item, index, accent, reduce, onOpen }: DoorProps) {
  const [opening, setOpening] = useState(false);
  const sweep = useSharedValue(0);
  const cardWidth = useSharedValue(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const sweepStyle = useAnimatedStyle(() => ({
    opacity: interpolate(sweep.value, [0, 0.1, 0.9, 1], [0, 1, 1, 0]),
    transform: [{ translateX: interpolate(sweep.value, [0, 1], [-140, cardWidth.value + 40]) }],
  }));

  const handlePress = () => {
    if (opening) return;
    setOpening(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);

    if (reduce) {
      onOpen(item.slug);
      setOpening(false);
      return;
    }

    sweep.value = withTiming(1, { duration: 460, easing: Easing.out(Easing.cubic) });
    timer.current = setTimeout(() => {
      onOpen(item.slug);
      setOpening(false);
      sweep.value = 0;
    }, 380);
  };

  return (
    <Animated.View
      entering={reduce ? undefined : FadeInDown.duration(520).delay(240 + index * 90)}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${item.title}. ${item.titleCount} titles. Open collection.`}
        onPress={handlePress}
        style={({ pressed }) => ({
          transform: [{ scale: pressed ? 0.985 : 1 }],
        })}
      >
        <View
          onLayout={(e) => {
            cardWidth.value = e.nativeEvent.layout.width;
          }}
          style={{
            minHeight: 158,
            borderRadius: 22,
            overflow: "hidden",
            borderWidth: 1,
            borderColor: accent + "44",
            backgroundColor: "#0D0D12",
          }}
        >
          <LinearGradient
            colors={[accent + "26", "#0D0D1200"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0.9, y: 1 }}
            style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
          />

          {/* thin lit edge along the top, like light under a door */}
          <LinearGradient
            colors={[accent + "00", accent + "CC", accent + "00"]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={{ position: "absolute", top: 0, left: 0, right: 0, height: 1 }}
          />

          {/* roman numeral watermark */}
          <AppText
            accessibilityElementsHidden
            importantForAccessibility="no"
            color={accent + "22"}
            style={{
              position: "absolute",
              right: 14,
              top: -6,
              fontSize: 92,
              lineHeight: 104,
              fontWeight: "800",
            }}
          >
            {ROMAN[index] ?? String(index + 1)}
          </AppText>

          <View style={{ flex: 1, padding: 20, justifyContent: "space-between", gap: 18 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <View
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: accent,
                  opacity: opening ? 1 : 0.7,
                }}
              />
              <AppText variant="caption" color={accent} style={{ letterSpacing: 2.2 }}>
                {opening ? "UNSEALING…" : `SEALED  ·  ${item.titleCount} TITLES`}
              </AppText>
            </View>

            <View style={{ gap: 6, maxWidth: "88%" }}>
              <AppText variant="heading" color={IVORY} style={{ letterSpacing: 0.3 }}>
                {item.title}
              </AppText>
              <AppText color={ASH} numberOfLines={2}>
                {item.subtitle}
              </AppText>
            </View>

            <AppText variant="caption" color={accent} style={{ letterSpacing: 2.2 }}>
              BREAK THE SEAL  ↗
            </AppText>
          </View>

          {/* light sweep that plays when the door is opened */}
          <Animated.View
            pointerEvents="none"
            style={[
              { position: "absolute", top: 0, bottom: 0, left: 0, width: 110 },
              sweepStyle,
            ]}
          >
            <LinearGradient
              colors={["#FFFFFF00", accent + "55", "#FFFFFF00"]}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={{ flex: 1 }}
            />
          </Animated.View>
        </View>
      </Pressable>
    </Animated.View>
  );
});

/* ------------------------------------------------------------------ */
/* Screen                                                              */
/* ------------------------------------------------------------------ */

export default function VaultScreen() {
  const router = useRouter();
  const reduce = useReducedMotionPref();
  const [collections, setCollections] = useState<VaultCollectionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const lineWidth = useSharedValue(reduce ? 72 : 0);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    return getVaultCollections()
      .then((data) => setCollections(data.collections))
      .catch((reason: unknown) =>
        setError(reason instanceof Error ? reason.message : "Couldn't load The Vault."),
      )
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (reduce) return;
    lineWidth.value = withDelay(
      350,
      withTiming(72, { duration: 900, easing: Easing.out(Easing.cubic) }),
    );
  }, [lineWidth, reduce]);

  const lineStyle = useAnimatedStyle(() => ({ width: lineWidth.value }));

  const openCollection = useCallback(
    (slug: string) => router.push({ pathname: "/vault/[slug]", params: { slug } }),
    [router],
  );

  return (
    <Screen edges={["top"]}>
      {/* the dark room */}
      <LinearGradient
        colors={[VOID, "#100D0A", VOID]}
        locations={[0, 0.45, 1]}
        style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
      />
      {!reduce ? <DustLayer /> : null}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: 56, gap: 22 }}
      >
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          style={{ alignSelf: "flex-start", paddingVertical: 8 }}
        >
          <AppText color={ASH}>‹  Back</AppText>
        </Pressable>

        {/* header */}
        <Animated.View
          entering={reduce ? undefined : FadeIn.duration(700)}
          style={{ alignItems: "center", gap: 10, paddingTop: 4 }}
        >
          <Emblem reduce={reduce} />
          <AppText variant="caption" color={GOLD} style={{ letterSpacing: 4, marginTop: 6 }}>
            CINELOGUE ORIGINALS
          </AppText>
          <AppText variant="display" color={IVORY} style={{ textAlign: "center", letterSpacing: 1 }}>
            The Vault
          </AppText>
          <Animated.View style={[{ height: 1, backgroundColor: GOLD + "AA", marginVertical: 4 }, lineStyle]} />
          <AppText color={ASH} style={{ textAlign: "center", maxWidth: 280, lineHeight: 22 }}>
            Sealed worlds, chosen by hand. Break one open.
          </AppText>
        </Animated.View>

        {loading ? (
          <View style={{ paddingVertical: 56, alignItems: "center", gap: 12 }}>
            <ActivityIndicator color={GOLD} />
            <AppText color={ASH}>Unlocking the Vault…</AppText>
          </View>
        ) : error ? (
          <View
            style={{
              padding: 20,
              borderRadius: 18,
              backgroundColor: "#0D0D12",
              borderWidth: 1,
              borderColor: GOLD + "33",
              gap: 10,
            }}
          >
            <AppText variant="heading" color={IVORY}>
              The Vault won't open
            </AppText>
            <AppText color={ASH}>{error}</AppText>
            <Pressable onPress={() => void load()}>
              <AppText color={GOLD}>Try again</AppText>
            </Pressable>
          </View>
        ) : (
          <View style={{ gap: 14 }}>
            {collections.map((item, index) => (
              <Door
                key={item.id}
                item={item}
                index={index}
                accent={COLLECTION_ACCENTS[index % COLLECTION_ACCENTS.length]}
                reduce={reduce}
                onOpen={openCollection}
              />
            ))}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}