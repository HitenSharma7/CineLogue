
import React, { memo } from "react";
import { Pressable, View } from "react-native";
import { AppText } from "@/components/AppText";
import { useTheme } from "@/styles/ThemeProvider";

type VaultHomeBannerProps = {
  onPress: () => void;
};

function VaultHomeBannerComponent({ onPress }: VaultHomeBannerProps) {
  const { theme } = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Explore The Vault"
      onPress={onPress}
      style={({ pressed }) => ({
        width: "100%",
        minHeight: 148,
        borderRadius: 24,
        overflow: "hidden",
        padding: 20,
        justifyContent: "space-between",
        backgroundColor: theme.colors.surfaceElevated,
        borderWidth: 1,
        borderColor: theme.colors.accent + "66",
        opacity: pressed ? 0.9 : 1,
        transform: [{ scale: pressed ? 0.99 : 1 }],
      })}
    >
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          width: 190,
          height: 190,
          borderRadius: 95,
          right: -55,
          top: -80,
          backgroundColor: theme.colors.accent + "20",
        }}
      />

      <View style={{ gap: 6 }}>
        <AppText variant="caption" color={theme.colors.accent}>
          CINELOGUE ORIGINALS · EXCLUSIVE CURATION
        </AppText>

        <AppText variant="display">The Vault</AppText>

        <AppText muted numberOfLines={2}>
          Seven handpicked worlds. Stories worth discovering.
        </AppText>
      </View>

      <AppText variant="caption" color={theme.colors.accent}>
        ENTER THE VAULT ↗
      </AppText>
    </Pressable>
  );
}

export const VaultHomeBanner = memo(VaultHomeBannerComponent);
