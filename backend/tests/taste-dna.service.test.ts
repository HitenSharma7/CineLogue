
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const mocks = vi.hoisted(() => ({
  findUserById: vi.fn(),
  findUserByUsername: vi.fn(),
  updateTasteDnaPrivacy: vi.fn(),
  findActivityRecords: vi.fn(),
  findMediaGenres: vi.fn(),
  findStatisticsRecords: vi.fn(),
  calculateTasteDna: vi.fn(),
  calculateTasteDnaArchetype: vi.fn(),
  calculateRatingPersonality: vi.fn(),
}));

vi.mock("../src/modules/taste-dna/taste-dna.repository", () => ({
  tasteDnaRepository: {
    findUserById: mocks.findUserById,
    findUserByUsername: mocks.findUserByUsername,
    updateTasteDnaPrivacy: mocks.updateTasteDnaPrivacy,
    findActivityRecords: mocks.findActivityRecords,
    findMediaGenres: mocks.findMediaGenres,
    findStatisticsRecords: mocks.findStatisticsRecords,
  },
}));

vi.mock("../src/modules/taste-dna/taste-dna.calculator", () => ({
  calculateTasteDna: mocks.calculateTasteDna,
}));

vi.mock("../src/modules/taste-dna/taste-dna.archetype", () => ({
  calculateTasteDnaArchetype: mocks.calculateTasteDnaArchetype,
}));

vi.mock("../src/modules/taste-dna/taste-dna.personality", () => ({
  calculateRatingPersonality: mocks.calculateRatingPersonality,
}));

import {
  fetchMyTasteDnaProfile,
  fetchPublicTasteDnaProfile,
  updateTasteDnaPrivacy,
} from "../src/modules/taste-dna/taste-dna.service";

const publicUser = {
  id: "user-1",
  username: "testuser",
  tasteDnaPublic: true,
};

const privateUser = {
  ...publicUser,
  tasteDnaPublic: false,
};

const statistics = {
  uniqueWatchedTitles: 0,
  moviesWatched: 0,
  seriesWatched: 0,
  totalWatches: 0,
  ratedTitles: 0,
  reviewedTitles: 0,
  activeWatchlistTitles: 0,
  averageRating: null,
  mostEngagedGenre: null,
};

function setupProfileBuild() {
  mocks.findActivityRecords.mockResolvedValue({
    watchHistory: [],
    ratings: [],
    reviews: [],
    activeWatchlist: [],
  });

  mocks.findMediaGenres.mockResolvedValue([]);

  mocks.findStatisticsRecords.mockResolvedValue({
    watchHistory: [],
    ratingAggregate: {
      _count: { _all: 0 },
      _avg: { value: null },
    },
    reviewCount: 0,
    activeWatchlistCount: 0,
  });

  mocks.calculateTasteDna.mockReturnValue({
    titleEngagement: [],
    genreEngagement: [],
    genrePreferences: [],
    statistics,
  });

  mocks.calculateTasteDnaArchetype.mockReturnValue({
    status: "BUILDING_DNA",
    primary: null,
    secondary: null,
    confidence: "LOW",
    eligibleTitleCount: 0,
    explanation: "Not enough activity yet.",
    scores: [],
  });

  mocks.calculateRatingPersonality.mockReturnValue({
    status: "BUILDING_PROFILE",
    personality: null,
    averageRating: null,
    ratedTitles: 0,
    watchedTitles: 0,
    ratingCoveragePercentage: 0,
    explanation: "Not enough ratings yet.",
  });
}

describe("Taste DNA service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setupProfileBuild();
  });

  describe("Public profile privacy", () => {
    it("allows access to a public profile", async () => {
      mocks.findUserByUsername.mockResolvedValue(publicUser);

      const result = await fetchPublicTasteDnaProfile(
        "testuser",
        null,
      );

      expect(result.profile.username).toBe("testuser");
      expect(result.profile.tasteDnaPublic).toBe(true);

      expect(mocks.findUserByUsername).toHaveBeenCalledWith(
        "testuser",
      );
    });

    it("blocks access to a private profile for another user", async () => {
      mocks.findUserByUsername.mockResolvedValue(privateUser);

      await expect(
        fetchPublicTasteDnaProfile("testuser", "user-2"),
      ).rejects.toMatchObject({
        statusCode: 404,
        code: "TASTE_DNA_NOT_FOUND",
      });

      expect(mocks.findActivityRecords).not.toHaveBeenCalled();
    });

    it("allows the owner to access their own private profile", async () => {
      mocks.findUserByUsername.mockResolvedValue(privateUser);

      const result = await fetchPublicTasteDnaProfile(
        "testuser",
        "user-1",
      );

      expect(result.profile.username).toBe("testuser");
      expect(result.profile.tasteDnaPublic).toBe(false);

      expect(mocks.findActivityRecords).toHaveBeenCalledWith(
        "user-1",
      );
    });

    it("returns 404 when the requested user does not exist", async () => {
      mocks.findUserByUsername.mockResolvedValue(null);

      await expect(
        fetchPublicTasteDnaProfile("missing", null),
      ).rejects.toMatchObject({
        statusCode: 404,
        code: "TASTE_DNA_NOT_FOUND",
      });

      expect(mocks.findActivityRecords).not.toHaveBeenCalled();
    });
  });

  describe("Authenticated profile", () => {
    it("returns the current user's profile", async () => {
      mocks.findUserById.mockResolvedValue(publicUser);

      const result = await fetchMyTasteDnaProfile("user-1");

      expect(result.profile.userId).toBe("user-1");
      expect(result.profile.username).toBe("testuser");
      expect(result.status).toBe("BUILDING_DNA");
    });

    it("returns 404 when the authenticated user does not exist", async () => {
      mocks.findUserById.mockResolvedValue(null);

      await expect(
        fetchMyTasteDnaProfile("missing"),
      ).rejects.toMatchObject({
        statusCode: 404,
        code: "USER_NOT_FOUND",
      });

      expect(mocks.findActivityRecords).not.toHaveBeenCalled();
    });
  });

  describe("Privacy updates", () => {
    it("updates the user's privacy setting", async () => {
      mocks.updateTasteDnaPrivacy.mockResolvedValue({
        tasteDnaPublic: false,
      });

      const result = await updateTasteDnaPrivacy(
        "user-1",
        false,
      );

      expect(result).toEqual({
        tasteDnaPublic: false,
      });

      expect(mocks.updateTasteDnaPrivacy).toHaveBeenCalledWith(
        "user-1",
        false,
      );
    });
  });
});
