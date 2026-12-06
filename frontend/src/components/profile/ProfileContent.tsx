
import React, { type ReactNode } from 'react';
import { Image, ScrollView, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

import { AppText } from '@/components/AppText';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { RADII, SPACING } from '@/constants/layout';
import type { UserProfile, UserRating, UserReview, UserStats } from '@/services/usersService';
import { useTheme } from '@/styles/ThemeProvider';

export type ProfilePresentationData = {
  profile: UserProfile & { stats: UserStats };
  reviews: UserReview[];
  ratings: UserRating[];
};

type Props = {
  data: ProfilePresentationData;
  headerActions?: ReactNode;
  relationshipActions?: ReactNode;
  ownerActions?: ReactNode;
  tasteDnaContent?: ReactNode;
};

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
}

function Stat({ icon, label, value }: { icon: keyof typeof Ionicons.glyphMap; label: string; value: number }) {
  const { theme } = useTheme();
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 5, paddingVertical: SPACING.md }}>
      <View style={{ width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.accentSoft }}>
        <Ionicons name={icon} size={17} color={theme.colors.accent} />
      </View>
      <AppText style={{ fontSize: 19, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{value.toLocaleString()}</AppText>
      <AppText muted style={{ fontSize: 10, fontWeight: '700', letterSpacing: 0.5 }}>{label.toUpperCase()}</AppText>
    </View>
  );
}

function SectionHeading({ title, subtitle, count }: { title: string; subtitle: string; count: number }) {
  const { theme } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: SPACING.sm }}>
      <View style={{ flex: 1, gap: 3 }}>
        <AppText variant="heading" style={{ fontWeight: '800' }}>{title}</AppText>
        <AppText muted variant="caption">{subtitle}</AppText>
      </View>
      <View style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: RADII.pill, backgroundColor: theme.colors.surfaceElevated }}>
        <AppText muted variant="caption" style={{ fontWeight: '700' }}>{count}</AppText>
      </View>
    </View>
  );
}

/** Shared social profile surface used by both the owner and visitors. */
export function ProfileContent({
  data,
  headerActions,
  relationshipActions,
  ownerActions,
  tasteDnaContent,
}: Props) {
  const { theme } = useTheme();
  const { profile, reviews, ratings } = data;
  const initials = profile.displayName.trim().charAt(0).toUpperCase() || '?';

  return (
    <Screen>
      <ScreenHeader title="Profile" />
      <ScrollView
        contentContainerStyle={{ paddingBottom: 56, gap: SPACING.xl }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Cinematic identity header */}
        <View style={{ marginHorizontal: SPACING.lg, marginTop: SPACING.sm, borderRadius: RADII.xl, overflow: 'hidden', backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border }}>
          <LinearGradient
            colors={theme.colors.heroGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ height: 138, padding: SPACING.lg, justifyContent: 'space-between', overflow: 'hidden' }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
              <Ionicons name="film-outline" size={14} color={theme.colors.accent} />
              <AppText style={{ color: theme.colors.accent, fontSize: 10, fontWeight: '900', letterSpacing: 2 }}>CINELOGUE MEMBER</AppText>
            </View>
            <View style={{ position: 'absolute', right: -26, top: -54, width: 190, height: 190, borderRadius: 95, borderWidth: 1, borderColor: theme.colors.accent, opacity: 0.22 }} />
            <View style={{ position: 'absolute', right: 22, top: 14, width: 110, height: 110, borderRadius: 55, borderWidth: 1, borderColor: theme.colors.accent, opacity: 0.18 }} />
            <AppText style={{ color: theme.colors.text, fontSize: 23, fontWeight: '900', letterSpacing: 1 }}>YOUR STORY.</AppText>
          </LinearGradient>

          <View style={{ paddingHorizontal: SPACING.lg, paddingBottom: SPACING.lg }}>
            <View style={{ marginTop: -48, marginBottom: SPACING.sm, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
              <View style={{ width: 100, height: 100, borderRadius: 50, padding: 4, backgroundColor: theme.colors.surface, borderWidth: 2, borderColor: theme.colors.accent }}>
                {profile.avatarUrl ? (
                  <Image source={{ uri: profile.avatarUrl }} style={{ width: '100%', height: '100%', borderRadius: 46, backgroundColor: theme.colors.surfaceElevated }} />
                ) : (
                  <View style={{ flex: 1, borderRadius: 46, backgroundColor: theme.colors.surfaceElevated, alignItems: 'center', justifyContent: 'center' }}>
                    <AppText style={{ fontSize: 34, fontWeight: '900' }}>{initials}</AppText>
                  </View>
                )}
              </View>
              {headerActions ? <View style={{ paddingBottom: 4 }}>{headerActions}</View> : null}
            </View>

            <View style={{ gap: 5 }}>
              <AppText style={{ fontSize: 25, lineHeight: 31, fontWeight: '900' }}>{profile.displayName}</AppText>
              <AppText muted style={{ fontSize: 14, fontWeight: '600' }}>@{profile.username}</AppText>
              {profile.bio ? (
                <AppText style={{ marginTop: 7, lineHeight: 22 }}>{profile.bio}</AppText>
              ) : (
                <AppText muted style={{ marginTop: 7, fontStyle: 'italic' }}>Still writing the story. No bio yet.</AppText>
              )}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 7 }}>
                <Ionicons name="calendar-outline" size={13} color={theme.colors.textMuted} />
                <AppText muted variant="caption">Joined {formatDate(profile.createdAt)}</AppText>
                <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: theme.colors.success, marginLeft: 5 }} />
                <AppText variant="caption" style={{ color: theme.colors.success, fontWeight: '700' }}>Cinephile</AppText>
              </View>
            </View>
          </View>
        </View>

        {relationshipActions ? <View style={{ marginHorizontal: SPACING.lg }}>{relationshipActions}</View> : null}

        {/* Activity snapshot */}
        <View style={{ marginHorizontal: SPACING.lg, paddingHorizontal: 4, borderRadius: RADII.xl, backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border }}>
          <View style={{ paddingHorizontal: SPACING.lg, paddingTop: SPACING.md, flexDirection: 'row', alignItems: 'center', gap: 7 }}>
            <Ionicons name="stats-chart" size={15} color={theme.colors.accent} />
            <AppText variant="caption" style={{ fontWeight: '900', letterSpacing: 1 }}>CINEMA ACTIVITY</AppText>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Stat icon="chatbubble-ellipses-outline" label="Reviews" value={profile.stats.reviews} />
            <View style={{ width: 1, height: 58, backgroundColor: theme.colors.border }} />
            <Stat icon="star-outline" label="Ratings" value={profile.stats.ratings} />
            <View style={{ width: 1, height: 58, backgroundColor: theme.colors.border }} />
            <Stat icon="bookmark-outline" label="Watchlist" value={profile.stats.watchlist} />
            <View style={{ width: 1, height: 58, backgroundColor: theme.colors.border }} />
            <Stat icon="checkmark-circle-outline" label="Watched" value={profile.stats.watched} />
          </View>
        </View>

        {/* Taste DNA - New section */}
        {tasteDnaContent ? (
          <View style={{ marginHorizontal: SPACING.lg, gap: SPACING.md }}>
            <View style={{ gap: 4 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.sm }}>
                <Ionicons name="finger-print-outline" size={19} color={theme.colors.accent} />
                <AppText variant="heading" style={{ fontWeight: '900' }}>
                  Your Taste DNA
                </AppText>
              </View>
              <AppText muted variant="caption">
                A personality profile built from your cinematic activity.
              </AppText>
            </View>

            {tasteDnaContent}
          </View>
        ) : null}

        {/* Recent reviews */}
        <View style={{ marginHorizontal: SPACING.lg, gap: SPACING.md }}>
          <SectionHeading title="Recent reviews" subtitle="Thoughts behind the ratings" count={reviews.length} />
          {reviews.length === 0 ? (
            <View style={{ padding: SPACING.xl, borderRadius: RADII.lg, backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border, alignItems: 'center', gap: SPACING.sm }}>
              <Ionicons name="chatbubble-ellipses-outline" size={25} color={theme.colors.textMuted} />
              <AppText muted>No reviews published yet.</AppText>
            </View>
          ) : reviews.map(review => (
            <View key={review.id} style={{ flexDirection: 'row', gap: SPACING.md, padding: SPACING.md, borderRadius: RADII.lg, backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border }}>
              {review.mediaItem.posterUrl ? (
                <Image source={{ uri: review.mediaItem.posterUrl }} style={{ width: 64, height: 94, borderRadius: RADII.sm, backgroundColor: theme.colors.surfaceElevated }} />
              ) : (
                <View style={{ width: 64, height: 94, borderRadius: RADII.sm, backgroundColor: theme.colors.surfaceElevated, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="film-outline" size={22} color={theme.colors.textMuted} />
                </View>
              )}
              <View style={{ flex: 1, gap: 6 }}>
                <AppText style={{ fontWeight: '800' }} numberOfLines={2}>{review.mediaItem.title}{review.mediaItem.year ? ` (${review.mediaItem.year})` : ''}</AppText>
                <AppText style={{ lineHeight: 20 }} numberOfLines={4}>{review.content}</AppText>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 'auto' }}>
                  <Ionicons name="heart-outline" size={13} color={theme.colors.textMuted} />
                  <AppText muted variant="caption">{review._count.likes} likes</AppText>
                  <AppText muted variant="caption"> · {formatDate(review.createdAt)}</AppText>
                </View>
              </View>
            </View>
          ))}
        </View>

        {/* Recent ratings */}
        <View style={{ marginHorizontal: SPACING.lg, gap: SPACING.md }}>
          <SectionHeading title="Recent ratings" subtitle="The films that made the cut" count={ratings.length} />
          {ratings.length === 0 ? (
            <View style={{ padding: SPACING.xl, borderRadius: RADII.lg, backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border, alignItems: 'center', gap: SPACING.sm }}>
              <Ionicons name="star-outline" size={25} color={theme.colors.textMuted} />
              <AppText muted>No ratings yet.</AppText>
            </View>
          ) : ratings.map(rating => (
            <View key={rating.id} style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.md, padding: SPACING.md, borderRadius: RADII.lg, backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border }}>
              {rating.mediaItem.posterUrl ? (
                <Image source={{ uri: rating.mediaItem.posterUrl }} style={{ width: 48, height: 70, borderRadius: RADII.sm, backgroundColor: theme.colors.surfaceElevated }} />
              ) : (
                <View style={{ width: 48, height: 70, borderRadius: RADII.sm, backgroundColor: theme.colors.surfaceElevated, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="film-outline" size={18} color={theme.colors.textMuted} />
                </View>
              )}
              <View style={{ flex: 1, gap: 4 }}>
                <AppText style={{ fontWeight: '800' }} numberOfLines={2}>{rating.mediaItem.title}</AppText>
                <AppText muted variant="caption">{rating.mediaItem.year ?? 'Year unavailable'} · {formatDate(rating.updatedAt)}</AppText>
              </View>
              <View style={{ minWidth: 48, paddingHorizontal: 10, paddingVertical: 8, borderRadius: RADII.md, backgroundColor: theme.colors.accentSoft, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 4 }}>
                <Ionicons name="star" size={13} color={theme.colors.rating} />
                <AppText style={{ fontWeight: '900', color: theme.colors.accent }}>{rating.value}</AppText>
              </View>
            </View>
          ))}
        </View>

        {ownerActions ? <View style={{ marginHorizontal: SPACING.lg, paddingTop: SPACING.md, borderTopWidth: 1, borderTopColor: theme.colors.border }}>{ownerActions}</View> : null}
        <View style={{ alignItems: 'center', paddingTop: SPACING.sm }}>
          <AppText muted variant="caption" style={{ letterSpacing: 1 }}>MADE FOR MOVIE LOVERS</AppText>
        </View>
      </ScrollView>
    </Screen>
  );
}
