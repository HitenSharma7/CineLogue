import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const prisma = vi.hoisted(() => {
  const db: any = {
  user: {
    findUnique: vi.fn(),
  },
  mediaItem: {
    findUnique: vi.fn(),
  },
  review: {
    create: vi.fn(),
    findMany: vi.fn(),
    count: vi.fn(),
    findUnique: vi.fn(),
    updateMany: vi.fn(),
    deleteMany: vi.fn(),
  },
  reviewLike: {
    upsert: vi.fn(),
    deleteMany: vi.fn(),
    count: vi.fn(),
  },
  rating: {
    upsert: vi.fn(),
    findMany: vi.fn(),
    findUnique: vi.fn(),
  },
  $transaction: vi.fn(),
  };
  db.$transaction = vi.fn((callback: (tx: any) => unknown) => callback(db));
  return db;
});

vi.mock("../src/lib/prisma", () => ({
  getPrismaClient: () => prisma,
}));

import { reviewsRepository } from "../src/modules/reviews/reviews.repository";

const now = new Date("2026-12-05T00:00:00.000Z");

function makeReview(overrides: Record<string, unknown> = {}) {
  return {
    id: "review-1",
    userId: "user-1",
    mediaItemId: "media-1",
    content: "A thoughtful review.",
    createdAt: now,
    updatedAt: now,
    user: {
      id: "user-1",
      username: "hiten",
      displayName: "Hiten",
    },
    _count: {
      likes: 2,
    },
    ...overrides,
  };
}

beforeEach(() => {
  prisma.rating.findMany.mockResolvedValue([]);
  prisma.rating.findUnique.mockResolvedValue(null);
  prisma.rating.upsert.mockResolvedValue({});
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("reviewsRepository", () => {
  describe("create", () => {
    it("creates a review and maps database content to API text", async () => {
      prisma.user.findUnique.mockResolvedValue({ id: "user-1" });
      prisma.mediaItem.findUnique.mockResolvedValue({ id: "media-1" });
      prisma.review.create.mockResolvedValue(makeReview());

      const result = await reviewsRepository.create({
        userId: "user-1",
        mediaItemId: "media-1",
        text: "A thoughtful review.",
        rating: 5,
      });

      expect(prisma.rating.upsert).toHaveBeenCalledWith(expect.objectContaining({
        create: { userId: "user-1", mediaItemId: "media-1", value: 5 },
        update: { value: 5 },
      }));
      expect(result.rating).toBe(5);
      expect(prisma.review.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: {
            userId: "user-1",
            mediaItemId: "media-1",
            content: "A thoughtful review.",
          },
        }),
      );
      expect(result.text).toBe("A thoughtful review.");
      expect(result.author.username).toBe("hiten");
      expect(result.likeCount).toBe(2);
      expect(result.likedByMe).toBe(false);
    });

    it("rejects creation when the user does not exist", async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      prisma.mediaItem.findUnique.mockResolvedValue({ id: "media-1" });

      await expect(
        reviewsRepository.create({
          userId: "missing-user",
          mediaItemId: "media-1",
          text: "Review",
          rating: 4,
        }),
      ).rejects.toMatchObject({
        statusCode: 404,
        code: "USER_NOT_FOUND",
      });

      expect(prisma.review.create).not.toHaveBeenCalled();
    });

    it("rejects creation when the media item does not exist", async () => {
      prisma.user.findUnique.mockResolvedValue({ id: "user-1" });
      prisma.mediaItem.findUnique.mockResolvedValue(null);

      await expect(
        reviewsRepository.create({
          userId: "user-1",
          mediaItemId: "missing-media",
          text: "Review",
          rating: 4,
        }),
      ).rejects.toMatchObject({
        statusCode: 404,
        code: "MEDIA_NOT_FOUND",
      });

      expect(prisma.review.create).not.toHaveBeenCalled();
    });

    it("maps the unique user/media constraint to a conflict", async () => {
      prisma.user.findUnique.mockResolvedValue({ id: "user-1" });
      prisma.mediaItem.findUnique.mockResolvedValue({ id: "media-1" });
      prisma.review.create.mockRejectedValue({ code: "P2002" });

      await expect(
        reviewsRepository.create({
          userId: "user-1",
          mediaItemId: "media-1",
          text: "Duplicate review",
          rating: 3,
        }),
      ).rejects.toMatchObject({
        statusCode: 409,
        code: "REVIEW_ALREADY_EXISTS",
      });
    });
  });

  describe("findManyByMedia", () => {
    it("paginates reviews and marks whether the current user liked each one", async () => {
      prisma.review.findMany.mockResolvedValue([
        makeReview({ likes: [{ id: "like-1" }] }),
      ]);
      prisma.review.count.mockResolvedValue(11);

      const result = await reviewsRepository.findManyByMedia({
        mediaItemId: "media-1",
        currentUserId: "user-1",
        page: 2,
        limit: 5,
        sort: "latest",
      });

      expect(prisma.review.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { mediaItemId: "media-1" },
          skip: 5,
          take: 5,
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        }),
      );
      expect(result.total).toBe(11);
      expect(result.items[0].likedByMe).toBe(true);
    });
  });

  describe("ownership operations", () => {
    it("updates only the review owned by the supplied user", async () => {
      prisma.review.updateMany.mockResolvedValue({ count: 1 });
      prisma.review.findUnique.mockResolvedValue(makeReview({
        content: "Updated review",
      }));

      const result = await reviewsRepository.updateOwned({
        reviewId: "review-1",
        userId: "user-1",
        text: "Updated review",
      });

      expect(prisma.review.updateMany).toHaveBeenCalledWith({
        where: { id: "review-1", userId: "user-1" },
        data: { content: "Updated review" },
      });
      expect(result?.text).toBe("Updated review");
    });

    it("does not update a review when the owner does not match", async () => {
      prisma.review.updateMany.mockResolvedValue({ count: 0 });

      const result = await reviewsRepository.updateOwned({
        reviewId: "review-1",
        userId: "another-user",
        text: "Attempted edit",
      });

      expect(result).toBeNull();
      expect(prisma.review.findUnique).not.toHaveBeenCalled();
    });

    it("deletes only the review owned by the supplied user", async () => {
      prisma.review.deleteMany.mockResolvedValue({ count: 1 });

      await expect(
        reviewsRepository.deleteOwned({
          reviewId: "review-1",
          userId: "user-1",
        }),
      ).resolves.toBe(true);

      expect(prisma.review.deleteMany).toHaveBeenCalledWith({
        where: { id: "review-1", userId: "user-1" },
      });
    });
  });

  describe("likes", () => {
    it("creates a like idempotently and returns the updated count", async () => {
      prisma.review.findUnique.mockResolvedValue({ id: "review-1" });
      prisma.reviewLike.upsert.mockResolvedValue({});
      prisma.reviewLike.count.mockResolvedValue(3);

      const result = await reviewsRepository.like({
        reviewId: "review-1",
        userId: "user-2",
      });

      expect(prisma.reviewLike.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            reviewId_userId: {
              reviewId: "review-1",
              userId: "user-2",
            },
          },
        }),
      );
      expect(result).toEqual({
        reviewId: "review-1",
        likeCount: 3,
        likedByMe: true,
      });
    });

    it("removes the current user's like and returns the updated count", async () => {
      prisma.review.findUnique.mockResolvedValue({ id: "review-1" });
      prisma.reviewLike.deleteMany.mockResolvedValue({ count: 1 });
      prisma.reviewLike.count.mockResolvedValue(1);

      const result = await reviewsRepository.unlike({
        reviewId: "review-1",
        userId: "user-2",
      });

      expect(prisma.reviewLike.deleteMany).toHaveBeenCalledWith({
        where: { reviewId: "review-1", userId: "user-2" },
      });
      expect(result).toEqual({
        reviewId: "review-1",
        likeCount: 1,
        likedByMe: false,
      });
    });

    it("returns not found when liking a missing review", async () => {
      prisma.review.findUnique.mockResolvedValue(null);

      await expect(
        reviewsRepository.like({
          reviewId: "missing-review",
          userId: "user-2",
        }),
      ).rejects.toMatchObject({
        statusCode: 404,
        code: "REVIEW_NOT_FOUND",
      });

      expect(prisma.reviewLike.upsert).not.toHaveBeenCalled();
    });
  });
});
