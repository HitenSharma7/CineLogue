
import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { AppText } from '@/components/AppText';
import { RADII, SPACING } from '@/constants/layout';
import { useTheme } from '@/styles/ThemeProvider';

type SortMode = 'recent' | 'highest';

type Review = {
  id: string;
  name: string;
  rating: number;
  date: string;
  text: string;
};

const INITIAL_REVIEWS: Review[] = [
  {
    id: '1',
    name: 'Aarav Mehta',
    rating: 5,
    date: 'Dec 02, 2026',
    text: 'An incredible cinematic experience. The storytelling, performances and music all come together beautifully.',
  },
  {
    id: '2',
    name: 'Riya Kapoor',
    rating: 4,
    date: 'Nov 28, 2026',
    text: 'Really enjoyed the overall experience. The performances were excellent, although the pacing could have been better.',
  },
  {
    id: '3',
    name: 'Kabir Singh',
    rating: 5,
    date: 'Nov 24, 2026',
    text: 'One of those titles that stays with you long after watching. Definitely worth your time.',
  },
  {
    id: '4',
    name: 'Ananya Sharma',
    rating: 3,
    date: 'Nov 19, 2026',
    text: 'Decent watch with some memorable moments. I expected a little more from the second half.',
  },
];

const STAR_COLOR = '#F5C55A';

function StarRating({
  rating,
  size = 15,
}: {
  rating: number;
  size?: number;
}) {
  return (
    <View style={styles.stars}>
      {Array.from({ length: 5 }, (_, index) => {
        const filled = index < rating;

        return (
          <AppText
            key={index}
            style={{
              fontSize: size,
              color: filled ? STAR_COLOR : 'rgba(128,128,128,0.35)',
            }}
          >
            ★
          </AppText>
        );
      })}
    </View>
  );
}

function UserAvatar({
  name,
  accent,
}: {
  name: string;
  accent: string;
}) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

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
      <AppText style={[styles.avatarText, { color: accent }]}>
        {initials}
      </AppText>
    </View>
  );
}

function RatingDistribution({
  reviews,
  accent,
  borderColor,
}: {
  reviews: Review[];
  accent: string;
  borderColor: string;
}) {
  const distribution = [5, 4, 3, 2, 1].map((rating) => {
    const count = reviews.filter(
      (review) => review.rating === rating,
    ).length;

    return {
      rating,
      count,
      percentage: reviews.length
        ? (count / reviews.length) * 100
        : 0,
    };
  });

  return (
    <View style={styles.distribution}>
      {distribution.map((item) => (
        <View key={item.rating} style={styles.distributionRow}>
          <AppText muted variant="caption" style={styles.distributionLabel}>
            {item.rating}
          </AppText>

          <View
            style={[
              styles.progressTrack,
              { backgroundColor: borderColor },
            ]}
          >
            <View
              style={[
                styles.progressFill,
                {
                  width: `${item.percentage}%`,
                  backgroundColor: accent,
                },
              ]}
            />
          </View>

          <AppText muted variant="caption" style={styles.distributionCount}>
            {item.count}
          </AppText>
        </View>
      ))}
    </View>
  );
}

function ReviewCard({
  review,
  accent,
  surface,
  border,
}: {
  review: Review;
  accent: string;
  surface: string;
  border: string;
}) {
  return (
    <View
      style={[
        styles.reviewCard,
        {
          backgroundColor: surface,
          borderColor: border,
        },
      ]}
    >
      <View style={styles.reviewHeader}>
        <View style={styles.userInfo}>
          <UserAvatar name={review.name} accent={accent} />

          <View style={styles.userDetails}>
            <AppText style={styles.userName}>
              {review.name}
            </AppText>

            <AppText variant="caption" muted>
              {review.date}
            </AppText>
          </View>
        </View>

        <StarRating rating={review.rating} size={13} />
      </View>

      <AppText muted style={styles.reviewText}>
        {review.text}
      </AppText>

      {review.name === 'You' && (
        <View
          style={[
            styles.yourReviewBadge,
            { backgroundColor: `${accent}18` },
          ]}
        >
          <AppText
            variant="caption"
            style={[styles.yourReviewText, { color: accent }]}
          >
            YOUR REVIEW
          </AppText>
        </View>
      )}
    </View>
  );
}

export function ReviewsSection() {
  const { theme } = useTheme();

  const accent = theme.colors.accent;
  const background = theme.colors.background;
  const surface = theme.colors.surfaceElevated;
  const border = theme.colors.border;

  const [reviews, setReviews] = useState(INITIAL_REVIEWS);
  const [sortMode, setSortMode] = useState<SortMode>('recent');

  const [modalVisible, setModalVisible] = useState(false);
  const [selectedRating, setSelectedRating] = useState(0);
  const [reviewText, setReviewText] = useState('');

  const averageRating = useMemo(() => {
    if (!reviews.length) return '0.0';

    const total = reviews.reduce(
      (sum, review) => sum + review.rating,
      0,
    );

    return (total / reviews.length).toFixed(1);
  }, [reviews]);

  const sortedReviews = useMemo(() => {
    const result = [...reviews];

    if (sortMode === 'highest') {
      return result.sort(
        (a, b) => b.rating - a.rating,
      );
    }

    return result;
  }, [reviews, sortMode]);

  const submitReview = () => {
    const text = reviewText.trim();

    if (!selectedRating || !text) return;

    const newReview: Review = {
      id: `local-${Date.now()}`,
      name: 'You',
      rating: selectedRating,
      date: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
      text,
    };

    setReviews((previous) => [newReview, ...previous]);
    setSortMode('recent');
    closeModal();
  };

  const closeModal = () => {
    setModalVisible(false);
    setSelectedRating(0);
    setReviewText('');
  };

  return (
    <View style={styles.container}>
      {/* Section heading */}
      <View style={styles.sectionHeader}>
        <View style={styles.headingText}>
          <AppText
            variant="caption"
            style={[styles.eyebrow, { color: accent }]}
          >
            COMMUNITY VOICES
          </AppText>

          <AppText variant="heading" style={styles.sectionTitle}>
            Reviews & Ratings
          </AppText>
        </View>

        <View
          style={[
            styles.countBadge,
            {
              backgroundColor: surface,
              borderColor: border,
            },
          ]}
        >
          <AppText variant="caption" style={styles.countText}>
            {reviews.length} Reviews
          </AppText>
        </View>
      </View>

      {/* Rating summary */}
      <View
        style={[
          styles.summaryCard,
          {
            backgroundColor: surface,
            borderColor: border,
          },
        ]}
      >
        <View style={styles.ratingOverview}>
          <AppText style={styles.averageRating}>
            {averageRating}
          </AppText>

          <StarRating
            rating={Math.round(Number(averageRating))}
            size={16}
          />

          <AppText variant="caption" muted style={styles.communityLabel}>
            Community rating
          </AppText>
        </View>

        <View
          style={[
            styles.summaryDivider,
            { backgroundColor: border },
          ]}
        />

        <View style={styles.ratingBreakdown}>
          <RatingDistribution
            reviews={reviews}
            accent={accent}
            borderColor={border}
          />
        </View>
      </View>

      {/* Write review button */}
      <Pressable
        onPress={() => setModalVisible(true)}
        style={({ pressed }) => [
          styles.writeButton,
          {
            backgroundColor: accent,
            opacity: pressed ? 0.82 : 1,
          },
        ]}
      >
        <AppText style={styles.writeButtonText}>
          Write a Review
        </AppText>
      </Pressable>

      {/* Reviews list heading */}
      <View style={styles.listHeader}>
        <AppText variant="heading" style={styles.listTitle}>
          What people are saying
        </AppText>

        <View style={styles.sortRow}>
          {(['recent', 'highest'] as SortMode[]).map((mode) => {
            const active = sortMode === mode;

            return (
              <Pressable
                key={mode}
                onPress={() => setSortMode(mode)}
                style={[
                  styles.sortButton,
                  {
                    backgroundColor: active
                      ? `${accent}18`
                      : surface,
                    borderColor: active ? accent : border,
                  },
                ]}
              >
                <AppText
                  variant="caption"
                  style={[
                    styles.sortText,
                    active && { color: accent },
                  ]}
                >
                  {mode === 'recent' ? 'Recent' : 'Top Rated'}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Reviews */}
      {sortedReviews.length > 0 ? (
        <View style={styles.reviewList}>
          {sortedReviews.map((review) => (
            <ReviewCard
              key={review.id}
              review={review}
              accent={accent}
              surface={surface}
              border={border}
            />
          ))}
        </View>
      ) : (
        <View
          style={[
            styles.emptyState,
            {
              backgroundColor: surface,
              borderColor: border,
            },
          ]}
        >
          <AppText variant="heading" style={styles.emptyTitle}>
            No reviews yet
          </AppText>

          <AppText variant="caption" muted style={styles.emptyDescription}>
            Be the first to share your thoughts about this title.
          </AppText>
        </View>
      )}

      {/* Write review modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={closeModal}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={closeModal}
          />

          <View
            style={[
              styles.modalContent,
              { backgroundColor: background },
            ]}
          >
            <View
              style={[
                styles.modalHandle,
                { backgroundColor: border },
              ]}
            />

            <View style={styles.modalHeader}>
              <View style={styles.modalHeadingText}>
                <AppText variant="heading" style={styles.modalTitle}>
                  Write your review
                </AppText>

                <AppText variant="caption" muted>
                  Share your experience with the community.
                </AppText>
              </View>

              <Pressable
                onPress={closeModal}
                style={[
                  styles.closeButton,
                  { backgroundColor: surface, borderColor: border },
                ]}
                hitSlop={10}
              >
                <AppText style={styles.closeButtonText}>
                  Close
                </AppText>
              </Pressable>
            </View>

            {/* Rating selector */}
            <View style={styles.inputSection}>
              <AppText style={styles.inputLabel}>
                YOUR RATING
              </AppText>

              <View style={styles.ratingPicker}>
                {[1, 2, 3, 4, 5].map((rating) => (
                  <Pressable
                    key={rating}
                    onPress={() => setSelectedRating(rating)}
                    hitSlop={6}
                  >
                    <AppText
                      style={{
                        fontSize: 36,
                        color:
                          rating <= selectedRating
                            ? STAR_COLOR
                            : 'rgba(128,128,128,0.35)',
                      }}
                    >
                      ★
                    </AppText>
                  </Pressable>
                ))}
              </View>

              <AppText variant="caption" muted style={styles.ratingHint}>
                {selectedRating
                  ? `${selectedRating} out of 5 stars`
                  : 'Select your rating'}
              </AppText>
            </View>

            {/* Review input */}
            <View style={styles.inputSection}>
              <View style={styles.inputLabelRow}>
                <AppText style={styles.inputLabel}>
                  YOUR REVIEW
                </AppText>

                <AppText variant="caption" muted>
                  {reviewText.length}/1000
                </AppText>
              </View>

              <TextInput
                value={reviewText}
                onChangeText={setReviewText}
                placeholder="What did you think about this title?"
                placeholderTextColor="rgba(128,128,128,0.8)"
                multiline
                maxLength={1000}
                textAlignVertical="top"
                style={[
                  styles.reviewInput,
                  {
                    backgroundColor: surface,
                    borderColor: border,
                    color: theme.colors.text,
                  },
                ]}
              />
            </View>

            {/* Submit */}
            <Pressable
              onPress={submitReview}
              disabled={!selectedRating || !reviewText.trim()}
              style={({ pressed }) => [
                styles.submitButton,
                {
                  backgroundColor: accent,
                  opacity:
                    !selectedRating || !reviewText.trim()
                      ? 0.4
                      : pressed
                        ? 0.82
                        : 1,
                },
              ]}
            >
              <AppText style={styles.submitButtonText}>
                Publish Review
              </AppText>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: SPACING.lg,
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },

  headingText: {
    flex: 1,
    gap: 4,
  },

  eyebrow: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 2.2,
  },

  sectionTitle: {
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.5,
  },

  countBadge: {
    borderWidth: 1,
    borderRadius: RADII.pill,
    paddingHorizontal: SPACING.md,
    paddingVertical: 7,
  },

  countText: {
    fontWeight: '700',
  },

  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.lg,
    padding: SPACING.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: RADII.lg,
  },

  ratingOverview: {
    minWidth: 100,
    alignItems: 'center',
    gap: 5,
  },

  averageRating: {
    fontSize: 42,
    lineHeight: 48,
    fontWeight: '900',
  },

  stars: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },

  communityLabel: {
    fontSize: 10,
    textAlign: 'center',
  },

  summaryDivider: {
    width: StyleSheet.hairlineWidth,
    alignSelf: 'stretch',
  },

  ratingBreakdown: {
    flex: 1,
  },

  distribution: {
    gap: 9,
  },

  distributionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  distributionLabel: {
    width: 12,
    fontSize: 11,
  },

  progressTrack: {
    flex: 1,
    height: 6,
    borderRadius: 5,
    overflow: 'hidden',
  },

  progressFill: {
    height: '100%',
    borderRadius: 5,
  },

  distributionCount: {
    width: 16,
    fontSize: 10,
    textAlign: 'right',
  },

  writeButton: {
    height: 52,
    borderRadius: RADII.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },

  writeButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },

  listHeader: {
    gap: SPACING.md,
    marginTop: SPACING.sm,
  },

  listTitle: {
    fontSize: 19,
    fontWeight: '900',
  },

  sortRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },

  sortButton: {
    borderWidth: 1,
    borderRadius: RADII.pill,
    paddingHorizontal: SPACING.md,
    paddingVertical: 7,
  },

  sortText: {
    fontWeight: '700',
  },

  reviewList: {
    gap: SPACING.md,
  },

  reviewCard: {
    padding: SPACING.lg,
    borderRadius: RADII.lg,
    borderWidth: StyleSheet.hairlineWidth,
    gap: SPACING.md,
  },

  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },

  userInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },

  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  avatarText: {
    fontSize: 14,
    fontWeight: '900',
  },

  userDetails: {
    flex: 1,
    gap: 3,
  },

  userName: {
    fontSize: 14,
    fontWeight: '800',
  },

  reviewText: {
    fontSize: 14,
    lineHeight: 22,
  },

  yourReviewBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: RADII.pill,
  },

  yourReviewText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
  },

  emptyState: {
    padding: SPACING.xl,
    borderRadius: RADII.lg,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    gap: SPACING.sm,
  },

  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
  },

  emptyDescription: {
    textAlign: 'center',
    lineHeight: 20,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.58)',
    justifyContent: 'flex-end',
  },

  modalContent: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xxl,
    gap: SPACING.lg,
  },

  modalHandle: {
    width: 42,
    height: 5,
    borderRadius: 5,
    alignSelf: 'center',
    marginBottom: SPACING.xs,
  },

  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },

  modalHeadingText: {
    flex: 1,
    gap: 4,
  },

  modalTitle: {
    fontSize: 23,
    fontWeight: '900',
  },

  closeButton: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADII.pill,
    borderWidth: 1,
  },

  closeButtonText: {
    fontSize: 12,
    fontWeight: '700',
  },

  inputSection: {
    gap: SPACING.sm,
  },

  inputLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  inputLabel: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.8,
  },

  ratingPicker: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: SPACING.md,
  },

  ratingHint: {
    textAlign: 'center',
  },

  reviewInput: {
    minHeight: 125,
    borderWidth: 1,
    borderRadius: RADII.lg,
    padding: SPACING.md,
    fontSize: 14,
    lineHeight: 22,
  },

  submitButton: {
    height: 54,
    borderRadius: RADII.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },

  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
  },
});
