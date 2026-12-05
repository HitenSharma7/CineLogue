import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  reviewRepo: {
    create: vi.fn(), findManyByMedia: vi.fn(), findById: vi.fn(), updateOwned: vi.fn(),
    deleteOwned: vi.fn(), findManyByUser: vi.fn(), like: vi.fn(), unlike: vi.fn(),
  },
  userRepo: {
    findById: vi.fn(), findByUsername: vi.fn(), update: vi.fn(), usernameTaken: vi.fn(),
    search: vi.fn(), stats: vi.fn(), reviews: vi.fn(), ratings: vi.fn(),
  },
  socialRepo: {
    findUser: vi.fn(), findPair: vi.fn(), createRequest: vi.fn(), transitionPending: vi.fn(),
    reopenRejected: vi.fn(), cancelRequest: vi.fn(), removeFriendship: vi.fn(),
    friends: vi.fn(), requests: vi.fn(), relationship: vi.fn(), searchUsers: vi.fn(),
  },
  traktSearch: { search: vi.fn(), lookupId: vi.fn() },
  traktDetails: { movie: vi.fn(), show: vi.fn(), movieCredits: vi.fn(), showCredits: vi.fn() },
  traktDiscovery: {
    trendingMovies: vi.fn(), trendingShows: vi.fn(), popularMovies: vi.fn(), popularShows: vi.fn(),
    anticipatedMovies: vi.fn(), anticipatedShows: vi.fn(),
  },
  prisma: {
    externalMediaId: { findMany: vi.fn() },
    mediaItem: { create: vi.fn() },
  },
}));

vi.mock("../src/modules/reviews/reviews.repository", () => ({ reviewsRepository: mocks.reviewRepo }));
vi.mock("../src/modules/users/users.repository", () => ({ usersRepository: mocks.userRepo }));
vi.mock("../src/modules/social/social.repository", () => ({ socialRepository: mocks.socialRepo }));
vi.mock("../src/integrations/trakt/trakt.search", () => ({ traktSearchService: mocks.traktSearch }));
vi.mock("../src/integrations/trakt/trakt.details", () => ({ traktDetailsService: mocks.traktDetails }));
vi.mock("../src/integrations/trakt/trakt.discovery", () => ({ traktDiscoveryService: mocks.traktDiscovery }));
vi.mock("../src/integrations/trakt/trakt.genres", () => ({ getTraktGenres: vi.fn() }));
vi.mock("../src/lib/prisma", () => ({ getPrismaClient: () => mocks.prisma }));

import { createMediaReview, fetchMediaReviews, fetchReviewById, editReview, removeReview, addReviewLike } from "../src/modules/reviews/reviews.service";
import { usersService } from "../src/modules/users/users.service";
import { socialService } from "../src/modules/social/social.service";
import { searchTitles, getDiscovery, getTitleDetails } from "../src/modules/movies/movies.service";
import { vaultService } from "../src/modules/vault/vault.service";
import { AppError } from "../src/utils/AppError";

const userId = "00000000-0000-4000-8000-000000000001";
const mediaId = "00000000-0000-4000-8000-000000000002";
const reviewId = "00000000-0000-4000-8000-000000000003";
const author = { id: userId, username: "hiten", displayName: "Hiten" };
const reviewRecord = {
  id: reviewId, mediaItemId: mediaId, userId, text: "Excellent film", rating: 5,
  createdAt: new Date("2026-01-01T00:00:00Z"), updatedAt: new Date("2026-01-02T00:00:00Z"),
  author, likeCount: 2, likedByMe: true,
};
const profile = {
  id: userId, username: "hiten", displayName: "Hiten", avatarUrl: null, bio: "Film fan",
  createdAt: new Date("2026-01-01T00:00:00Z"), updatedAt: new Date("2026-01-02T00:00:00Z"),
};

beforeEach(() => {
  vi.clearAllMocks();
});
afterEach(() => vi.restoreAllMocks());

describe("Reviews service", () => {
  it("creates a review with the caller-supplied internal user and media IDs", async () => {
    mocks.reviewRepo.create.mockResolvedValue(reviewRecord);
    const result = await createMediaReview({ userId, mediaItemId: mediaId, text: "Excellent film", rating: 5 });
    expect(mocks.reviewRepo.create).toHaveBeenCalledWith({ userId, mediaItemId: mediaId, text: "Excellent film", rating: 5 });
    expect(result).toMatchObject({ id: reviewId, author, rating: 5, likeCount: 2 });
  });
  it("returns correct pagination and preserves optional current-user context", async () => {
    mocks.reviewRepo.findManyByMedia.mockResolvedValue({ items: [reviewRecord], total: 21 });
    const result = await fetchMediaReviews({ mediaItemId: mediaId, currentUserId: null, page: 2, limit: 10, sort: "latest" });
    expect(mocks.reviewRepo.findManyByMedia).toHaveBeenCalledWith({ mediaItemId: mediaId, currentUserId: null, page: 2, limit: 10, sort: "latest" });
    expect(result.pagination).toEqual({ page: 2, limit: 10, total: 21, pages: 3 });
    expect(result.reviews).toHaveLength(1);
  });
  it("returns 404 for missing review and does not leak ownership", async () => {
    mocks.reviewRepo.findById.mockResolvedValue(null);
    await expect(fetchReviewById({ reviewId, currentUserId: userId })).rejects.toMatchObject({ statusCode: 404, code: "REVIEW_NOT_FOUND" });
    mocks.reviewRepo.updateOwned.mockResolvedValue(null);
    await expect(editReview({ reviewId, userId, text: "Changed" })).rejects.toMatchObject({ statusCode: 404, code: "REVIEW_NOT_FOUND" });
  });
  it("deletes only an owned review and reports missing ownership as not found", async () => {
    mocks.reviewRepo.deleteOwned.mockResolvedValue(false);
    await expect(removeReview({ reviewId, userId })).rejects.toMatchObject({ statusCode: 404 });
    mocks.reviewRepo.deleteOwned.mockResolvedValue(true);
    await expect(removeReview({ reviewId, userId })).resolves.toBeUndefined();
  });
  it("delegates idempotent-like semantics to the repository", async () => {
    mocks.reviewRepo.like.mockResolvedValue({ reviewId, likeCount: 1, likedByMe: true });
    await expect(addReviewLike({ reviewId, userId })).resolves.toEqual({ reviewId, likeCount: 1, likedByMe: true });
  });
});

describe("Users service", () => {
  it("maps own profile and fails clearly when it does not exist", async () => {
    mocks.userRepo.findById.mockResolvedValue(profile);
    expect(await usersService.getMe(userId)).toMatchObject({ id: userId, username: "hiten", bio: "Film fan" });
    mocks.userRepo.findById.mockResolvedValue(null);
    await expect(usersService.getMe(userId)).rejects.toMatchObject({ statusCode: 404, code: "USER_NOT_FOUND" });
  });
  it("blocks duplicate usernames before writing", async () => {
    mocks.userRepo.usernameTaken.mockResolvedValue(true);
    await expect(usersService.updateMe(userId, { username: "taken" })).rejects.toMatchObject({ statusCode: 409, code: "USERNAME_TAKEN" });
    expect(mocks.userRepo.update).not.toHaveBeenCalled();
  });
  it("calculates search pagination and excludes no profile fields in DTO mapping", async () => {
    mocks.userRepo.search.mockResolvedValue({ items: [profile], total: 31 });
    const result = await usersService.search("hit", 2, 10);
    expect(result.pagination).toEqual({ page: 2, limit: 10, total: 31, pages: 4 });
    expect(result.users[0]).toMatchObject({ username: "hiten" });
    expect(result.users[0]).not.toHaveProperty("clerkId");
  });
  it("returns profile statistics and paginated review activity", async () => {
    mocks.userRepo.findByUsername.mockResolvedValue(profile);
    mocks.userRepo.stats.mockResolvedValue({ reviews: 3, ratings: 8, watchlist: 2, watched: 10 });
    expect(await usersService.stats("hiten")).toEqual({ reviews: 3, ratings: 8, watchlist: 2, watched: 10 });
    mocks.userRepo.reviews.mockResolvedValue({ items: [{ id: reviewId }], total: 1 });
    expect(await usersService.activity("reviews", "hiten", 1, 10)).toMatchObject({ reviews: [{ id: reviewId }], pagination: { total: 1, pages: 1 } });
  });
});

describe("Social service state transitions", () => {
  it("rejects self requests and unknown users", async () => {
    await expect(socialService.sendRequest(userId, userId)).rejects.toMatchObject({ code: "SELF_FRIEND_REQUEST" });
    mocks.socialRepo.findUser.mockResolvedValue(null);
    await expect(socialService.sendRequest(userId, mediaId)).rejects.toMatchObject({ statusCode: 404, code: "USER_NOT_FOUND" });
  });
  it("creates a new outgoing request", async () => {
    mocks.socialRepo.findUser.mockResolvedValue({ id: mediaId });
    mocks.socialRepo.findPair.mockResolvedValue(null);
    mocks.socialRepo.createRequest.mockResolvedValue({ id: reviewId });
    await expect(socialService.sendRequest(userId, mediaId)).resolves.toEqual({ status: "OUTGOING_PENDING", requestId: reviewId });
  });
  it("rejects duplicate outgoing requests and blocks already-friends requests", async () => {
    mocks.socialRepo.findUser.mockResolvedValue({ id: mediaId });
    mocks.socialRepo.findPair.mockResolvedValue({ id: reviewId, status: "PENDING", requestedById: userId });
    await expect(socialService.sendRequest(userId, mediaId)).rejects.toMatchObject({ code: "REQUEST_ALREADY_SENT" });
    mocks.socialRepo.findPair.mockResolvedValue({ id: reviewId, status: "ACCEPTED", requestedById: userId });
    await expect(socialService.sendRequest(userId, mediaId)).rejects.toMatchObject({ code: "ALREADY_FRIENDS" });
  });
  it("automatically accepts a pending reverse request", async () => {
    mocks.socialRepo.findUser.mockResolvedValue({ id: mediaId });
    mocks.socialRepo.findPair.mockResolvedValue({ id: reviewId, status: "PENDING", requestedById: mediaId });
    mocks.socialRepo.transitionPending.mockResolvedValue({ id: reviewId, status: "ACCEPTED" });
    await expect(socialService.sendRequest(userId, mediaId)).resolves.toEqual({ status: "FRIENDS", requestId: reviewId });
    expect(mocks.socialRepo.transitionPending).toHaveBeenCalledWith(reviewId, userId, "ACCEPTED");
  });
  it("returns 404 when an incoming request cannot be transitioned", async () => {
    mocks.socialRepo.transitionPending.mockResolvedValue(null);
    await expect(socialService.respond(userId, reviewId, "ACCEPTED")).rejects.toMatchObject({ code: "REQUEST_NOT_FOUND" });
  });
  it("prevents self-removal and enforces friendship ownership", async () => {
    await expect(socialService.removeFriend(userId, userId)).rejects.toMatchObject({ code: "INVALID_FRIENDSHIP" });
    mocks.socialRepo.removeFriendship.mockResolvedValue({ count: 0 });
    await expect(socialService.removeFriend(userId, mediaId)).rejects.toMatchObject({ code: "FRIENDSHIP_NOT_FOUND" });
  });
  it("maps friend lists to the other participant and computes pagination", async () => {
    mocks.socialRepo.friends.mockResolvedValue({
      items: [{ id: reviewId, userAId: userId, userBId: mediaId, updatedAt: new Date("2026-01-01Z"), userA: { id: userId, username: "hiten", displayName: "Hiten", avatarUrl: null }, userB: { id: mediaId, username: "friend", displayName: "Friend", avatarUrl: null } }],
      total: 1,
    });
    const result = await socialService.listFriends(userId, 1, 20);
    expect(result.friends[0].user.id).toBe(mediaId);
    expect(result.pagination).toEqual({ page: 1, limit: 20, total: 1, pages: 1 });
  });
  it("does not allow querying own relationship", async () => {
    await expect(socialService.relationship(userId, userId)).rejects.toMatchObject({ code: "SELF_RELATIONSHIP" });
  });
});

describe("Movies service orchestration", () => {
  it("normalizes Trakt search results into the public title contract", async () => {
    mocks.traktSearch.search.mockResolvedValue({
      items: [{ type: "movie", score: 0.9, item: { title: "The Matrix", year: 1999, ids: { trakt: 123, imdb: "tt0133093", tmdb: 603 } } }],
      pagination: { page: 1, pageCount: 1, itemCount: 1 },
    });
    const result = await searchTitles({ q: "matrix", page: 1 });
    expect(result.results[0]).toMatchObject({ title: "The Matrix", type: "movie" });
    expect(result.pagination.total).toBe(1);
  });
  it("preserves typed application errors and rejects invalid TMDb details requests", async () => {
    await expect(getTitleDetails({ id: "603" }, {})).rejects.toMatchObject({ statusCode: 400, code: "VALIDATION_ERROR" });
    mocks.traktSearch.lookupId.mockResolvedValue({ items: [], pagination: { page: 1, pageCount: 0, itemCount: 0 } });
    await expect(getTitleDetails({ id: "tt0133093" }, {})).rejects.toMatchObject({ statusCode: 404, code: "TITLE_NOT_FOUND" });
  });
  it("uses the matching discovery endpoint and maps pagination", async () => {
    mocks.traktDiscovery.trendingMovies.mockResolvedValue({
      items: [{ movie: { title: "Arrival", year: 2016, ids: { trakt: 1, tmdb: 329865 } } }],
      pagination: { page: 2, pageCount: 5, itemCount: 50 },
    });
    const result = await getDiscovery("trending", { type: "movie", page: 2, limit: 10 });
    expect(mocks.traktDiscovery.trendingMovies).toHaveBeenCalledWith({ page: 2, limit: 10, genres: undefined, countries: undefined, languages: undefined });
    expect(result.pagination).toEqual({ page: 2, pages: 5, total: 50 });
    expect(result.results[0].title).toBe("Arrival");
  });
});

describe("Vault module", () => {
  it("lists only published collection metadata without embedding all title records", () => {
    const result = vaultService.listCollections();
    expect(result.featuredSlug).toBe("forgotten-gems");
    expect(result.collections.length).toBeGreaterThan(0);
    expect(result.collections[0]).toHaveProperty("titleCount");
    expect(result.collections[0]).not.toHaveProperty("titles");
  });
  it("rejects unknown collection slugs", async () => {
    await expect(vaultService.getCollection("not-a-collection")).rejects.toMatchObject({ statusCode: 404, code: "VAULT_COLLECTION_NOT_FOUND" });
  });
  it("returns a safe unavailable title when Trakt cannot resolve a curated entry", async () => {
    mocks.traktSearch.search.mockResolvedValue({ items: [], pagination: { page: 1, pageCount: 0, itemCount: 0 } });
    const result = await vaultService.getCollection("forgotten-gems", { offset: 0, limit: 1 });
    expect(result.titles).toHaveLength(1);
    expect(result.titles[0]).toMatchObject({ status: "unavailable", data: null, traktId: null });
    expect(result.pagination).toMatchObject({ offset: 0, limit: 1, total: expect.any(Number) });
  });
});
