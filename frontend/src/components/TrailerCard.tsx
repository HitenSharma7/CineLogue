import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import * as WebBrowser from 'expo-web-browser';

import { AppText } from '@/components/AppText';
import { RADII, SPACING } from '@/constants/layout';
import { useTheme } from '@/styles/ThemeProvider';

type TrailerCardProps = {
  trailerUrl: string;
};

function getYouTubeId(value: string): string | null {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();

    if (host === 'youtu.be') {
      return url.pathname.split('/').filter(Boolean)[0] ?? null;
    }

    if (
      host === 'youtube.com' ||
      host === 'www.youtube.com' ||
      host === 'm.youtube.com'
    ) {
      if (url.pathname === '/watch') return url.searchParams.get('v');
      const parts = url.pathname.split('/').filter(Boolean);
      if (parts[0] === 'embed' || parts[0] === 'shorts') return parts[1] ?? null;
    }
  } catch {
    return null;
  }

  return null;
}

export function TrailerCard({ trailerUrl }: TrailerCardProps) {
  const { theme } = useTheme();
  const [opening, setOpening] = useState(false);
  const videoId = useMemo(() => getYouTubeId(trailerUrl), [trailerUrl]);
  const thumbnail = videoId
    ? `https://img.youtube.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`
    : null;

  const openTrailer = async () => {
    if (opening) return;

    setOpening(true);
    try {
      await WebBrowser.openBrowserAsync(trailerUrl);
    } finally {
      setOpening(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.heading}>
        <View style={{ flex: 1 }}>
          <AppText variant="caption" style={[styles.eyebrow, { color: theme.colors.accent }]}>
            PREVIEW
          </AppText>
          <AppText variant="heading" style={styles.title}>
            Official Trailer
          </AppText>
        </View>
        <AppText muted variant="caption">
          {videoId ? 'YOUTUBE' : 'WATCH VIDEO'}
        </AppText>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Play official trailer"
        onPress={openTrailer}
        disabled={opening}
        style={[
          styles.preview,
          { backgroundColor: theme.colors.surfaceElevated, borderColor: theme.colors.border },
        ]}
      >
        {thumbnail ? (
          <Image
            source={{ uri: thumbnail }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={250}
          />
        ) : (
          <LinearGradient
            colors={[theme.colors.surfaceElevated, theme.colors.background]}
            style={StyleSheet.absoluteFill}
          />
        )}

        <LinearGradient
          colors={['rgba(0,0,0,0.05)', 'rgba(0,0,0,0.68)']}
          style={StyleSheet.absoluteFill}
        />

        <View style={styles.playButton}>
          <AppText style={styles.playIcon}>▶</AppText>
        </View>

        <View style={styles.previewFooter}>
          <AppText style={styles.previewLabel}>
            {opening ? 'Opening trailer…' : 'Play trailer'}
          </AppText>
          <AppText style={styles.externalLabel}>OPENS IN APP BROWSER</AppText>
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: SPACING.md,
  },
  heading: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: SPACING.md,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 2.2,
    marginBottom: 4,
  },
  title: {
    fontSize: 23,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  preview: {
    width: '100%',
    aspectRatio: 16 / 9,
    overflow: 'hidden',
    borderRadius: RADII.lg,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playButton: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: 'rgba(245,197,90,0.96)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 8,
  },
  playIcon: {
    color: '#171717',
    fontSize: 23,
    fontWeight: '900',
    marginLeft: 4,
  },
  previewFooter: {
    position: 'absolute',
    left: SPACING.lg,
    right: SPACING.lg,
    bottom: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  previewLabel: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  externalLabel: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.1,
  },
});
