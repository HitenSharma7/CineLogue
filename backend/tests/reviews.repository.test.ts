
import { beforeEach, describe, expect, it, vi } from "vitest";

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    review: {
      create: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      count: vi.fn(),
      updateMany: vi.fn(),
      deleteMany: vi.fn(),
    },
    reviewLike: {
      upsert: vi.fn(),
      deleteMany: vi.fn(),
      count: vi.fn(),
      findUnique: vi.fn(),
    },
  },
}));

vi.mock("../src/config/prisma", () => ({
  prisma: prismaMock,
}));

import { reviewsRepository } from "../src/modules/reviews/reviews.repository";

const reviewRow = {
  id: "review-1",
  mediaItemId: "media-1",
  userId: "user-1",
  content: "Excellent movie!",
  createdAt: new Date("2026-12-04T10:00:00.000Z"),
  updatedAt: new Date("2026-12-04T10:00:00.000Z"),
  user: {
    id: "user-1",
    username: "testuser",
    displayName: "Test User",
  },
  _count: { likes: 3 },
  likes: [{ id: "like-1" }],
};

describe("Reviews repository", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("creates a review and maps the database result", async () => {
    prismaMock.review.create.mockResolvedValue(reviewRow);

    const result = await reviewsRepository.create({
      userId: "user-1",
      mediaItemId: "media-1",
      text: "Excellent movie!",
    });

    expect(prismaMock.review.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          userId: "user-1",
          mediaItemId: "media-1",
          content: "Excellent movie!",
        },
      }),
    );

    expect(result.text).toBe("Excellent movie!");
    expect(result.author.username).toBe("testuser");
    expect(result.likeCount).toBe(3);
    expect(result.likedByMe).toBe(true);
  });

  it("fetches media reviews with pagination and latest sorting", async () => {
    prismaMock.review.findMany.mockResolvedValue([reviewRow]);
    prismaMock.review.count.mockResolvedValue(1);

    const result = await reviewsRepository.findManyByMedia({
      mediaItemId: "media-1",
      currentUserId: "user-1",
      page: 2,
      limit: 10,
      sort: "latest",
    });

    expect(prismaMock.review.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { mediaItemId: "media-1" },
        skip: 10,
        take: 10,
        orderBy: [{ createdAt: "desc" }],
      }),
    );

    expect(result.total).toBe(1);
    expect(result.items).toHaveLength(1);
  });

  it("supports oldest and mostLiked sorting", async () => {
    prismaMock.review.findMany.mockResolvedValue([]);
    prismaMock.review.count.mockResolvedValue(0);

    await reviewsRepository.findManyByMedia({
      mediaItemId: "media-1",
      currentUserId: null,
      page: 1,
      limit: 10,
      sort: "oldest",
    });

    expect(prismaMock.review.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({
        orderBy: [{ createdAt: "asc" }],
      }),
    );

    await reviewsRepository.findManyByMedia({
      mediaItemId: "media-1",
      currentUserId: null,
      page: 1,
      limit: 10,
      sort: "mostLiked",
    });

    expect(prismaMock.review.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({
        orderBy: [
          { likes: { _count: "desc" } },
          { createdAt: "desc" },
        ],
      }),
    );
  });

  it("returns a review by ID or null when missing", async () => {
    prismaMock.review.findUnique
      .mockResolvedValueOnce(reviewRow)
      .mockResolvedValueOnce(null);

    const found = await reviewsRepository.findById({
      reviewId: "review-1",
      currentUserId: "user-1",
    });

    const missing = await reviewsRepository.findById({
      reviewId: "missing",
      currentUserId: null,
    });

    expect(found?.id).toBe("review-1");
    expect(missing).toBeNull();
  });

  it("updates only a review owned by the requesting user", async () => {
    prismaMock.review.updateMany.mockResolvedValue({ count: 1 });
    prismaMock.review.findUnique.mockResolvedValue({
      ...reviewRow,
      content: "Updated review",
    });

    const result = await reviewsRepository.updateOwned({
      reviewId: "review-1",
      userId: "user-1",
      text: "Updated review",
    });

    expect(prismaMock.review.updateMany).toHaveBeenCalledWith({
      where: { id: "review-1", userId: "user-1" },
      data: { content: "Updated review" },
    });

    expect(result?.text).toBe("Updated review");
  });

  it("returns null when an update affects no owned review", async () => {
    prismaMock.review.updateMany.mockResolvedValue({ count: 0 });

    const result = await reviewsRepository.updateOwned({
      reviewId: "review-1",
      userId: "wrong-user",
      text: "Updated review",
    });

    expect(result).toBeNull();
    expect(prismaMock.review.findUnique).not.toHaveBeenCalled();
  });

  it("deletes only a review owned by the requesting user", async () => {
    prismaMock.review.deleteMany
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 0 });

    const deleted = await reviewsRepository.deleteOwned({
      reviewId: "review-1",
      userId: "user-1",
    });

    const notDeleted = await reviewsRepository.deleteOwned({
      reviewId: "review-1",
      userId: "wrong-user",
    });

    expect(deleted).toBe(true);
    expect(notDeleted).toBe(false);
  });

  it("fetches reviews written by a user", async () => {
    prismaMock.review.findMany.mockResolvedValue([reviewRow]);
    prismaMock.review.count.mockResolvedValue(1);

    const result = await reviewsRepository.findManyByUser({
      userId: "user-1",
      page: 1,
      limit: 10,
      sort: "latest",
    });

    expect(prismaMock.review.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "user-1" },
        skip: 0,
        take: 10,
      }),
    );

    expect(result.total).toBe(1);
    expect(result.items[0].id).toBe("review-1");
  });

  it("likes a review and returns the updated like state", async () => {
    prismaMock.reviewLike.upsert.mockResolvedValue({});
    prismaMock.reviewLike.count.mockResolvedValue(4);
    prismaMock.reviewLike.findUnique.mockResolvedValue({ id: "like-1" });

    const result = await reviewsRepository.like({
      reviewId: "review-1",
      userId: "user-1",
    });

    expect(prismaMock.reviewLike.upsert).toHaveBeenCalled();
    expect(result).toEqual({
      reviewId: "review-1",
      likeCount: 4,
      likedByMe: true,
    });
  });

  it("unlikes a review and returns the updated like state", async () => {
    prismaMock.reviewLike.deleteMany.mockResolvedValue({ count: 1 });
    prismaMock.reviewLike.count.mockResolvedValue(2);
    prismaMock.reviewLike.findUnique.mockResolvedValue(null);

    const result = await reviewsRepository.unlike({
      reviewId: "review-1",
      userId: "user-1",
    });

    expect(prismaMock.reviewLike.deleteMany).toHaveBeenCalledWith({
      where: { reviewId: "review-1", userId: "user-1" },
    });

    expect(result).toEqual({
      reviewId: "review-1",
      likeCount: 2,
      likedByMe: false,
    });
  });
});
