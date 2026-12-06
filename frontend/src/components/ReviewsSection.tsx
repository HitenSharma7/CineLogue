import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '@clerk/expo';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { AppText } from '@/components/AppText';
import { RADII, SPACING } from '@/constants/layout';
import {
  createReviewMediaItem,
  deleteMediaReview,
  getMediaReviews,
  likeReview,
  publishMediaReview,
  resolveReviewMediaId,
  unlikeReview,
  updateMediaReview,
  type Review,
} from '@/services/reviewsService';
import type { TitleDetails } from '@/type/movie';
import { ApiError } from '@/services/apiClient';
import { useTheme } from '@/styles/ThemeProvider';

type SortMode = 'recent' | 'highest';
const STAR_COLOR = '#F5C55A';

function StarRating({ rating, size = 15 }: { rating: number; size?: number }) {
  return (
    <View style={styles.stars}>
      {Array.from({ length: 5 }, (_, index) => (
        <AppText key={index} style={{ fontSize: size, color: index < rating ? STAR_COLOR : 'rgba(128,128,128,0.35)' }}>★</AppText>
      ))}
    </View>
  );
}

function UserAvatar({
  name,
  accent,
  avatarUrl,
}: {
  name: string;
  accent: string;
  avatarUrl?: string | null;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  const shouldShowImage = Boolean(avatarUrl?.trim()) && !imageFailed;

  return (
    <View
      style={[
        styles.avatar,
        {
          backgroundColor: `${accent}18`,
          borderColor: `${accent}45`,
        },
      ]}
    >
      {shouldShowImage ? (
        <Image
          source={{ uri: avatarUrl!.trim() }}
          style={styles.avatarImage}
          resizeMode="cover"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <AppText style={[styles.avatarText, { color: accent }]}>
          {initials || '?'}
        </AppText>
      )}
    </View>
  );
}

function ReviewCard({
  review,
  accent,
  surface,
  border,
  isSignedIn,
  isLikePending,
  onToggleLike,
  onEdit,
  onDelete,
}: {
  review: Review;
  accent: string;
  surface: string;
  border: string;
  isSignedIn: boolean;
  isLikePending: boolean;
  onToggleLike: (review: Review) => void;
  onEdit: (review: Review) => void;
  onDelete: (review: Review) => void;
}) {
  const name = review.author.displayName?.trim() || review.author.username;
  const date = new Date(review.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  return (
    <View style={[styles.reviewCard, { backgroundColor: surface, borderColor: border }]}>
      <View style={styles.reviewHeader}>
        <View style={styles.userInfo}>
          <UserAvatar name={name} accent={accent} avatarUrl={review.author.avatarUrl} />
          <View style={styles.userDetails}>
            <AppText style={styles.userName}>{name}</AppText>
            <AppText variant="caption" muted>@{review.author.username} · {date}</AppText>
          </View>
        </View>
        {review.rating != null ? <StarRating rating={review.rating} size={13} /> : null}
      </View>
      <AppText muted style={styles.reviewText}>{review.text}</AppText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={review.likedByMe ? `Unlike review, ${review.likeCount} likes` : `Like review, ${review.likeCount} likes`}
        accessibilityState={{ disabled: isLikePending, selected: review.likedByMe }}
        disabled={isLikePending}
        onPress={() => onToggleLike(review)}
        hitSlop={6}
        style={({ pressed }) => [
          styles.likeButton,
          {
            backgroundColor: review.likedByMe ? `${accent}18` : 'transparent',
            borderColor: review.likedByMe ? `${accent}55` : border,
            opacity: isLikePending ? 0.55 : pressed ? 0.7 : 1,
          },
        ]}
      >
        <AppText style={[styles.likeIcon, { color: review.likedByMe ? accent : 'rgba(128,128,128,0.9)' }]}>
          {review.likedByMe ? '♥' : '♡'}
        </AppText>
        <AppText variant="caption" style={[styles.likeLabel, review.likedByMe && { color: accent }]}>
          {review.likedByMe ? 'Liked' : 'Like'}
        </AppText>
        <AppText variant="caption" muted style={styles.likeCount}>
          {review.likeCount}
        </AppText>
      </Pressable>
      {review.isMine ? (
        <View style={styles.ownerActions}>
          <Pressable accessibilityRole="button" onPress={() => onEdit(review)} hitSlop={8} style={[styles.ownerActionButton, { borderColor: border }]}>
            <AppText variant="caption" style={[styles.ownerActionText, { color: accent }]}>Edit</AppText>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => onDelete(review)} hitSlop={8} style={[styles.ownerActionButton, { borderColor: '#D94A4A' }]}>
            <AppText variant="caption" style={[styles.ownerActionText, { color: '#D94A4A' }]}>Delete</AppText>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

export function ReviewsSection({ title }: { title: Pick<TitleDetails, 'ids' | 'title' | 'type' | 'year' | 'poster'> }) {
  const { theme } = useTheme();
  const { getToken, isSignedIn } = useAuth();

  // Clerk may provide a new getToken function reference between renders.
  // Keep the latest getter in a ref so review-loading callbacks stay stable.
  const getTokenRef = useRef(getToken);

  useEffect(() => {
    getTokenRef.current = getToken;
  }, [getToken]);

  const accent = theme.colors.accent;
  const background = theme.colors.background;
  const surface = theme.colors.surfaceElevated;
  const border = theme.colors.border;

  const [mediaItemId, setMediaItemId] = useState<string | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [total, setTotal] = useState(0);
  const [sortMode, setSortMode] = useState<SortMode>('recent');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [selectedRating, setSelectedRating] = useState(0);
  const [reviewText, setReviewText] = useState('');
  const [pendingLikeIds, setPendingLikeIds] = useState<Set<string>>(() => new Set());

  const loadReviews = useCallback(
    async (resolvedId: string, isCurrent: () => boolean = () => true) => {
      const token = await getTokenRef.current();
      const result = await getMediaReviews(resolvedId, token, 'latest');

      if (!isCurrent()) return;

      setReviews(result.reviews);
      setTotal(result.pagination.total);
    },
    [],
  );

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setMediaItemId(null);
    setReviews([]);
    setTotal(0);

    (async () => {
      try {
        if (!title.ids.imdb && title.ids.tmdb == null) {
          throw new Error('This title has no supported IMDb or TMDb identifier.');
        }
        const resolvedId = await resolveReviewMediaId(title);
        if (!resolvedId) {
          if (!active) return;
          setMediaItemId(null);
          setReviews([]);
          setTotal(0);
          return;
        }
        if (!active) return;
        setMediaItemId(resolvedId);
        await loadReviews(resolvedId, () => active);
      } catch (cause) {
        if (!active) return;
        setError(cause instanceof Error ? cause.message : 'Could not load reviews.');
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => { active = false; };
  }, [title.ids.imdb, title.ids.tmdb, title.title, title.type, title.year, title.poster, loadReviews]);

  const averageRating = useMemo(() => {
    const rated = reviews.filter((review) => review.rating != null);
    if (!rated.length) return '—';
    return (rated.reduce((sum, review) => sum + (review.rating ?? 0), 0) / rated.length).toFixed(1);
  }, [reviews]);

  const distribution = useMemo(() => [5, 4, 3, 2, 1].map((rating) => {
    const count = reviews.filter((review) => review.rating === rating).length;
    const ratedCount = reviews.filter((review) => review.rating != null).length;
    return { rating, count, percentage: ratedCount ? count / ratedCount * 100 : 0 };
  }), [reviews]);

  const sortedReviews = useMemo(() => {
    const copy = [...reviews];
    return sortMode === 'highest'
      ? copy.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
      : copy.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }, [reviews, sortMode]);

  const toggleReviewLike = async (review: Review) => {
    if (!isSignedIn) {
      setNotice('Sign in to like reviews.');
      return;
    }
    if (pendingLikeIds.has(review.id)) return;

    const wasLiked = review.likedByMe;
    setNotice(null);
    setPendingLikeIds((current) => new Set(current).add(review.id));
    setReviews((current) => current.map((item) => item.id === review.id
      ? { ...item, likedByMe: !wasLiked, likeCount: Math.max(0, item.likeCount + (wasLiked ? -1 : 1)) }
      : item));

    try {
      const token = await getTokenRef.current();
      if (!token) throw new ApiError('http', 'Please sign in to like a review.', 401);

      if (wasLiked) {
        await unlikeReview(review.id, token);
      } else {
        const result = await likeReview(review.id, token);
        setReviews((current) => current.map((item) => item.id === review.id
          ? { ...item, likeCount: result.likeCount, likedByMe: result.likedByMe }
          : item));
      }
    } catch (cause) {
      // Roll back the optimistic state when the request fails.
      setReviews((current) => current.map((item) => item.id === review.id
        ? { ...item, likedByMe: wasLiked, likeCount: Math.max(0, item.likeCount + (wasLiked ? 1 : -1)) }
        : item));
      setNotice(cause instanceof Error ? cause.message : 'Could not update your like. Please try again.');
    } finally {
      setPendingLikeIds((current) => {
        const next = new Set(current);
        next.delete(review.id);
        return next;
      });
    }
  };

  const closeModal = () => {
    setModalVisible(false);
    setEditingReviewId(null);
    setSelectedRating(0);
    setReviewText('');
    setSubmitError(null);
  };

  const openEditModal = (review: Review) => {
    setEditingReviewId(review.id);
    setSelectedRating(review.rating ?? 0);
    setReviewText(review.text);
    setSubmitError(null);
    setModalVisible(true);
  };

  const confirmDeleteReview = (review: Review) => {
    Alert.alert(
      'Delete review?',
      'This action cannot be undone. Your review and its rating will be deleted.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const token = await getTokenRef.current();
              if (!token) throw new ApiError('http', 'Please sign in again to delete your review.', 401);
              await deleteMediaReview(review.id, token);
              setReviews((current) => current.filter((item) => item.id !== review.id));
              setTotal((current) => Math.max(0, current - 1));
              setNotice('Your review was deleted.');
            } catch (cause) {
              setNotice(cause instanceof Error ? cause.message : 'Could not delete your review.');
            }
          },
        },
      ],
    );
  };

  const submitReview = async () => {
    const text = reviewText.trim();
    if (!selectedRating || !text || submitting) return;
    setSubmitting(true);
    setSubmitError(null);
    setNotice(null);
    try {
      const token = await getToken();
      if (!token) throw new ApiError('http', 'Please sign in to publish a review.', 401);
      const resolvedId = mediaItemId ?? await createReviewMediaItem(title, token);
      if (!mediaItemId) setMediaItemId(resolvedId);
      if (editingReviewId) {
        await updateMediaReview(editingReviewId, { text, rating: selectedRating }, token);
      } else {
        await publishMediaReview(resolvedId, { text, rating: selectedRating }, token);
      }
      closeModal();
      await loadReviews(resolvedId);
    } catch (cause) {
      setSubmitError(cause instanceof Error ? cause.message : editingReviewId ? 'Could not update your review.' : 'Could not publish your review.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.sectionHeader}>
        <View style={styles.headingText}>
          <AppText variant="caption" style={[styles.eyebrow, { color: accent }]}>COMMUNITY VOICES</AppText>
          <AppText variant="heading" style={styles.sectionTitle}>Reviews & Ratings</AppText>
        </View>
        <View style={[styles.countBadge, { backgroundColor: surface, borderColor: border }]}>
          <AppText variant="caption" style={styles.countText}>{total} Reviews</AppText>
        </View>
      </View>

      <View style={[styles.summaryCard, { backgroundColor: surface, borderColor: border }]}>
        <View style={styles.ratingOverview}>
          <AppText style={styles.averageRating}>{averageRating}</AppText>
          <StarRating rating={averageRating === '—' ? 0 : Math.round(Number(averageRating))} size={16} />
          <AppText variant="caption" muted style={styles.communityLabel}>Latest 50 ratings</AppText>
        </View>
        <View style={[styles.summaryDivider, { backgroundColor: border }]} />
        <View style={styles.ratingBreakdown}>
          {distribution.map((item) => (
            <View key={item.rating} style={styles.distributionRow}>
              <AppText muted variant="caption" style={styles.distributionLabel}>{item.rating}</AppText>
              <View style={[styles.progressTrack, { backgroundColor: border }]}>
                <View style={[styles.progressFill, { width: `${item.percentage}%`, backgroundColor: accent }]} />
              </View>
              <AppText muted variant="caption" style={styles.distributionCount}>{item.count}</AppText>
            </View>
          ))}
        </View>
      </View>

      <Pressable
        onPress={() => { if (isSignedIn) { setEditingReviewId(null); setSelectedRating(0); setReviewText(''); setSubmitError(null); setModalVisible(true); } else setNotice('Sign in to publish a review.'); }}
        disabled={loading}
        style={({ pressed }) => [styles.writeButton, { backgroundColor: accent, opacity: loading ? 0.45 : pressed ? 0.82 : 1 }]}
      >
        <AppText style={styles.writeButtonText}>{isSignedIn ? 'Write a Review' : 'Sign in to Review'}</AppText>
      </Pressable>
      {notice ? <AppText variant="caption" muted>{notice}</AppText> : null}

      <View style={styles.listHeader}>
        <AppText variant="heading" style={styles.listTitle}>What people are saying</AppText>
        <View style={styles.sortRow}>
          {(['recent', 'highest'] as SortMode[]).map((mode) => {
            const active = sortMode === mode;
            return (
              <Pressable key={mode} onPress={() => setSortMode(mode)} style={[styles.sortButton, { backgroundColor: active ? `${accent}18` : surface, borderColor: active ? accent : border }]}>
                <AppText variant="caption" style={[styles.sortText, active && { color: accent }]}>{mode === 'recent' ? 'Recent' : 'Top rated · latest 50'}</AppText>
              </Pressable>
            );
          })}
        </View>
      </View>

      {loading ? (
        <View style={styles.stateBox}><ActivityIndicator color={accent} /><AppText variant="caption" muted>Loading community reviews…</AppText></View>
      ) : error ? (
        <View style={[styles.emptyState, { backgroundColor: surface, borderColor: border }]}>
          <AppText variant="heading" style={styles.emptyTitle}>Reviews unavailable</AppText>
          <AppText variant="caption" muted style={styles.emptyDescription}>{error}</AppText>
          {mediaItemId ? <Pressable onPress={() => loadReviews(mediaItemId).catch((cause) => setError(cause instanceof Error ? cause.message : 'Could not load reviews.'))}><AppText style={{ color: accent, fontWeight: '800' }}>Try again</AppText></Pressable> : null}
        </View>
      ) : sortedReviews.length ? (
        <View style={styles.reviewList}>
          {sortedReviews.map((review) => <ReviewCard key={review.id} review={review} accent={accent} surface={surface} border={border} isSignedIn={Boolean(isSignedIn)} isLikePending={pendingLikeIds.has(review.id)} onToggleLike={toggleReviewLike} onEdit={openEditModal} onDelete={confirmDeleteReview} />)}
        </View>
      ) : (
        <View style={[styles.emptyState, { backgroundColor: surface, borderColor: border }]}>
          <AppText variant="heading" style={styles.emptyTitle}>No reviews yet</AppText>
          <AppText variant="caption" muted style={styles.emptyDescription}>No one has reviewed this title yet. Be the first to share your thoughts.</AppText>
        </View>
      )}

      <Modal visible={modalVisible} transparent animationType="slide" statusBarTranslucent onRequestClose={closeModal}>
        <View style={styles.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={closeModal} />
          <View style={[styles.modalContent, { backgroundColor: background }]}>
            <View style={[styles.modalHandle, { backgroundColor: border }]} />
            <View style={styles.modalHeader}>
              <View style={styles.modalHeadingText}>
                <AppText variant="heading" style={styles.modalTitle}>{editingReviewId ? 'Edit your review' : 'Write your review'}</AppText>
                <AppText variant="caption" muted>Your review will be visible to the CineLogue community.</AppText>
              </View>
              <Pressable onPress={closeModal} style={[styles.closeButton, { backgroundColor: surface, borderColor: border }]}><AppText style={styles.closeButtonText}>Close</AppText></Pressable>
            </View>
            <View style={styles.inputSection}>
              <AppText style={styles.inputLabel}>YOUR RATING</AppText>
              <View style={styles.ratingPicker}>
                {[1, 2, 3, 4, 5].map((rating) => (
                  <Pressable key={rating} onPress={() => setSelectedRating(rating)} hitSlop={6}>
                    <AppText style={{ fontSize: 36, color: rating <= selectedRating ? STAR_COLOR : 'rgba(128,128,128,0.35)' }}>★</AppText>
                  </Pressable>
                ))}
              </View>
              <AppText variant="caption" muted style={styles.ratingHint}>{selectedRating ? `${selectedRating} out of 5 stars` : 'Select your rating'}</AppText>
            </View>
            <View style={styles.inputSection}>
              <View style={styles.inputLabelRow}>
                <AppText style={styles.inputLabel}>YOUR REVIEW</AppText>
                <AppText variant="caption" muted>{reviewText.length}/5000</AppText>
              </View>
              <TextInput
                value={reviewText}
                onChangeText={setReviewText}
                placeholder="What did you think about this title?"
                placeholderTextColor="rgba(128,128,128,0.8)"
                multiline
                maxLength={5000}
                textAlignVertical="top"
                style={[styles.reviewInput, { backgroundColor: surface, borderColor: border, color: theme.colors.text }]}
              />
            </View>
            {submitError ? <AppText variant="caption" color={accent}>{submitError}</AppText> : null}
            <Pressable onPress={submitReview} disabled={!selectedRating || !reviewText.trim() || submitting} style={({ pressed }) => [styles.submitButton, { backgroundColor: accent, opacity: !selectedRating || !reviewText.trim() || submitting ? 0.4 : pressed ? 0.82 : 1 }]}>
              {submitting ? <ActivityIndicator color="#FFFFFF" /> : <AppText style={styles.submitButtonText}>{editingReviewId ? 'Save Changes' : 'Publish Review'}</AppText>}
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: SPACING.lg },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: SPACING.sm },
  headingText: { flex: 1, gap: 4 },
  eyebrow: { fontSize: 10, fontWeight: '900', letterSpacing: 2.2 },
  sectionTitle: { fontSize: 24, fontWeight: '900', letterSpacing: -0.5 },
  countBadge: { borderWidth: 1, borderRadius: RADII.pill, paddingHorizontal: SPACING.md, paddingVertical: 7 },
  countText: { fontWeight: '700' },
  summaryCard: { flexDirection: 'row', alignItems: 'center', gap: SPACING.lg, padding: SPACING.lg, borderWidth: StyleSheet.hairlineWidth, borderRadius: RADII.lg },
  ratingOverview: { minWidth: 100, alignItems: 'center', gap: 5 },
  averageRating: { fontSize: 42, lineHeight: 48, fontWeight: '900' },
  stars: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  communityLabel: { fontSize: 10, textAlign: 'center' },
  summaryDivider: { width: StyleSheet.hairlineWidth, alignSelf: 'stretch' },
  ratingBreakdown: { flex: 1, gap: 9 },
  distributionRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  distributionLabel: { width: 12, fontSize: 11 },
  progressTrack: { flex: 1, height: 6, borderRadius: 5, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 5 },
  distributionCount: { width: 16, fontSize: 10, textAlign: 'right' },
  writeButton: { height: 52, borderRadius: RADII.lg, alignItems: 'center', justifyContent: 'center' },
  writeButtonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  listHeader: { gap: SPACING.md, marginTop: SPACING.sm },
  listTitle: { fontSize: 19, fontWeight: '900' },
  sortRow: { flexDirection: 'row', gap: SPACING.sm },
  sortButton: { borderWidth: 1, borderRadius: RADII.pill, paddingHorizontal: SPACING.md, paddingVertical: 7 },
  sortText: { fontWeight: '700' },
  reviewList: { gap: SPACING.md },
  reviewCard: { padding: SPACING.lg, borderRadius: RADII.lg, borderWidth: StyleSheet.hairlineWidth, gap: SPACING.md },
  reviewHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: SPACING.sm },
  userInfo: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  avatar: { width: 42, height: 42, borderRadius: 21, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  avatarImage: { width: '100%', height: '100%', borderRadius: 21 },
  avatarText: { fontSize: 14, fontWeight: '900' },
  userDetails: { flex: 1, gap: 3 },
  userName: { fontSize: 14, fontWeight: '800' },
  reviewText: { fontSize: 14, lineHeight: 22 },
  likeButton: { alignSelf: 'flex-start', minHeight: 34, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 11, borderRadius: RADII.pill, borderWidth: 1 },
  likeIcon: { fontSize: 17, lineHeight: 20, fontWeight: '800' },
  likeLabel: { fontWeight: '800' },
  likeCount: { fontVariant: ['tabular-nums'] },
  ownerActions: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, alignSelf: 'flex-end' },
  ownerActionButton: { minWidth: 62, alignItems: 'center', justifyContent: 'center', paddingHorizontal: SPACING.md, paddingVertical: 7, borderRadius: RADII.pill, borderWidth: 1 },
  ownerActionText: { fontWeight: '800' },
  emptyState: { padding: SPACING.xl, borderRadius: RADII.lg, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', gap: SPACING.sm },
  emptyTitle: { fontSize: 18, fontWeight: '800' },
  emptyDescription: { textAlign: 'center', lineHeight: 20 },
  stateBox: { minHeight: 110, alignItems: 'center', justifyContent: 'center', gap: SPACING.sm },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.58)', justifyContent: 'flex-end' },
  modalContent: { borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: SPACING.xl, paddingTop: SPACING.md, paddingBottom: SPACING.xxl, gap: SPACING.lg },
  modalHandle: { width: 42, height: 5, borderRadius: 5, alignSelf: 'center', marginBottom: SPACING.xs },
  modalHeader: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  modalHeadingText: { flex: 1, gap: 4 },
  modalTitle: { fontSize: 23, fontWeight: '900' },
  closeButton: { paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, borderRadius: RADII.pill, borderWidth: 1 },
  closeButtonText: { fontSize: 12, fontWeight: '700' },
  inputSection: { gap: SPACING.sm },
  inputLabelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  inputLabel: { fontSize: 10, fontWeight: '900', letterSpacing: 1.8 },
  ratingPicker: { flexDirection: 'row', justifyContent: 'center', gap: SPACING.md },
  ratingHint: { textAlign: 'center' },
  reviewInput: { minHeight: 125, borderWidth: 1, borderRadius: RADII.lg, padding: SPACING.md, fontSize: 14, lineHeight: 22 },
  submitButton: { height: 54, borderRadius: RADII.lg, alignItems: 'center', justifyContent: 'center' },
  submitButtonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '900' },
});
