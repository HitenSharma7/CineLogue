
import { beforeEach, describe, expect, it, vi } from "vitest";

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    user: {
      findUnique: vi.fn(),
    },
    watchHistory: {
      findMany: vi.fn(),
    },
    rating: {
      findMany: vi.fn(),
      aggregate: vi.fn(),
    },
    review: {
      findMany: vi.fn(),
      count: vi.fn(),
    },
    watchlist: {
      findMany: vi.fn(),
      count: vi.fn(),
    },
    mediaItem: {
      findMany: vi.fn(),
    },
  },
}));

vi.mock("../src/config/prisma", () => ({
  prisma: prismaMock,
}));

import { tasteDnaRepository } from "../src/modules/taste-dna/taste-dna.repository";

describe("Taste DNA repository", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("User lookup", () => {
    it("finds a user by ID with privacy settings", async () => {
      const user = {
        id: "user-1",
        username: "testuser",
        tasteDnaPublic: true,
      };

      prismaMock.user.findUnique.mockResolvedValue(user);

      const result = await tasteDnaRepository.findUserById("user-1");

      expect(prismaMock.user.findUnique).toHaveBeenCalledWith({
        where: { id: "user-1" },
        select: {
          id: true,
          username: true,
          tasteDnaPublic: true,
        },
      });

      expect(result).toEqual(user);
    });

    it("finds a user by username", async () => {
      const user = {
        id: "user-1",
        username: "testuser",
        tasteDnaPublic: false,
      };

      prismaMock.user.findUnique.mockResolvedValue(user);

      const result =
        await tasteDnaRepository.findUserByUsername("testuser");

      expect(prismaMock.user.findUnique).toHaveBeenCalledWith({
        where: { username: "testuser" },
        select: {
          id: true,
          username: true,
          tasteDnaPublic: true,
        },
      });

      expect(result).toEqual(user);
    });

    it("returns null when a user does not exist", async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);

      const result = await tasteDnaRepository.findUserById("missing");

      expect(result).toBeNull();
    });
  });

  describe("User activity retrieval", () => {
    it("retrieves watch history, ratings, reviews and active watchlist", async () => {
      const watchHistory = [
        { mediaItemId: "media-1", watchCount: 3 },
      ];

      const ratings = [
        { mediaItemId: "media-1", value: 4.5 },
      ];

      const reviews = [
        { mediaItemId: "media-1" },
      ];

      const activeWatchlist = [
        { mediaItemId: "media-2" },
      ];

      prismaMock.watchHistory.findMany.mockResolvedValue(watchHistory);
      prismaMock.rating.findMany.mockResolvedValue(ratings);
      prismaMock.review.findMany.mockResolvedValue(reviews);
      prismaMock.watchlist.findMany.mockResolvedValue(activeWatchlist);

      const result =
        await tasteDnaRepository.findActivityRecords("user-1");

      expect(prismaMock.watchHistory.findMany).toHaveBeenCalledWith({
        where: { userId: "user-1" },
        select: {
          mediaItemId: true,
          watchCount: true,
        },
      });

      expect(prismaMock.rating.findMany).toHaveBeenCalledWith({
        where: { userId: "user-1" },
        select: {
          mediaItemId: true,
          value: true,
        },
      });

      expect(prismaMock.review.findMany).toHaveBeenCalledWith({
        where: { userId: "user-1" },
        select: {
          mediaItemId: true,
        },
      });

      expect(prismaMock.watchlist.findMany).toHaveBeenCalledWith({
        where: {
          userId: "user-1",
          removedAt: null,
        },
        select: {
          mediaItemId: true,
        },
      });

      expect(result).toEqual({
        watchHistory,
        ratings,
        reviews,
        activeWatchlist,
      });
    });
  });

  describe("Genre retrieval", () => {
    it("retrieves genres and release years associated with media items", async () => {
      const mediaGenres = [
        {
          id: "media-1",
          year: 2020,
          genres: [
            {
              genre: {
                id: "genre-1",
                name: "Science Fiction",
                slug: "science-fiction",
              },
            },
          ],
        },
      ];

      prismaMock.mediaItem.findMany.mockResolvedValue(mediaGenres);

      const result = await tasteDnaRepository.findMediaGenres([
        "media-1",
      ]);

      expect(prismaMock.mediaItem.findMany).toHaveBeenCalledWith({
        where: {
          id: {
            in: ["media-1"],
          },
        },
        select: {
          id: true,
          year: true,
          genres: {
            select: {
              genre: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                },
              },
            },
          },
        },
      });

      expect(result).toEqual(mediaGenres);
    });

    it("returns an empty array without querying when no media IDs are supplied", async () => {
      const result = await tasteDnaRepository.findMediaGenres([]);

      expect(result).toEqual([]);
      expect(prismaMock.mediaItem.findMany).not.toHaveBeenCalled();
    });
  });

  describe("Statistics retrieval", () => {
    it("retrieves watch, rating, review and active watchlist statistics", async () => {
      const watchHistory = [
        {
          watchCount: 3,
          mediaItem: {
            id: "media-1",
            mediaType: "MOVIE",
          },
        },
        {
          watchCount: 1,
          mediaItem: {
            id: "media-2",
            mediaType: "SERIES",
          },
        },
      ];

      const ratingAggregate = {
        _count: { _all: 1 },
        _avg: { value: 4.5 },
      };

      prismaMock.watchHistory.findMany.mockResolvedValue(watchHistory);
      prismaMock.rating.aggregate.mockResolvedValue(ratingAggregate);
      prismaMock.review.count.mockResolvedValue(1);
      prismaMock.watchlist.count.mockResolvedValue(2);

      const result =
        await tasteDnaRepository.findStatisticsRecords("user-1");

      expect(prismaMock.watchHistory.findMany).toHaveBeenCalledWith({
        where: { userId: "user-1" },
        select: {
          watchCount: true,
          mediaItem: {
            select: {
              id: true,
              mediaType: true,
            },
          },
        },
      });

      expect(prismaMock.rating.aggregate).toHaveBeenCalledWith({
        where: { userId: "user-1" },
        _count: {
          _all: true,
        },
        _avg: {
          value: true,
        },
      });

      expect(prismaMock.review.count).toHaveBeenCalledWith({
        where: { userId: "user-1" },
      });

      expect(prismaMock.watchlist.count).toHaveBeenCalledWith({
        where: {
          userId: "user-1",
          removedAt: null,
        },
      });

      expect(result).toEqual({
        watchHistory,
        ratingAggregate,
        reviewCount: 1,
        activeWatchlistCount: 2,
      });
    });

    it("handles users with no activity or ratings", async () => {
      prismaMock.watchHistory.findMany.mockResolvedValue([]);
      prismaMock.rating.aggregate.mockResolvedValue({
        _count: { _all: 0 },
        _avg: { value: null },
      });
      prismaMock.review.count.mockResolvedValue(0);
      prismaMock.watchlist.count.mockResolvedValue(0);

      const result =
        await tasteDnaRepository.findStatisticsRecords("user-1");

      expect(result.watchHistory).toEqual([]);
      expect(result.ratingAggregate._count._all).toBe(0);
      expect(result.ratingAggregate._avg.value).toBeNull();
      expect(result.reviewCount).toBe(0);
      expect(result.activeWatchlistCount).toBe(0);
    });
  });
});
