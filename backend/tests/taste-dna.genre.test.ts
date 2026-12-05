
import { describe, expect, it } from "vitest";
import {
  calculateGenreEngagement,
} from "../src/modules/taste-dna/taste-dna.calculator";
import type {
  TitleEngagement,
} from "../src/modules/taste-dna/taste-dna.calculator";
import type {
  TasteDnaMediaGenres,
} from "../src/modules/taste-dna/taste-dna.repository";

function createTitleEngagement(
  mediaItemId: string,
  engagementScore: number,
): TitleEngagement {
  return {
    mediaItemId,
    watchCount: 1,
    watchPoints: engagementScore,
    ratingPoints: 0,
    reviewPoints: 0,
    watchlistPoints: 0,
    engagementScore,
  };
}

describe("calculateGenreEngagement", () => {
  it("distributes a title score equally across its genres", () => {
    const engagement = [
      createTitleEngagement("movie-1", 9),
    ];

    const mediaGenres: TasteDnaMediaGenres = [
      {
        id: "movie-1",
        genres: [
          { genre: { id: "g1", name: "Action", slug: "action" } },
          { genre: { id: "g2", name: "Thriller", slug: "thriller" } },
          { genre: { id: "g3", name: "Sci-Fi", slug: "sci-fi" } },
        ],
      },
    ];

    const result = calculateGenreEngagement(
      engagement,
      mediaGenres,
    );

    expect(result).toHaveLength(3);
    expect(result.map((genre) => genre.score)).toEqual([3, 3, 3]);
  });

  it("accumulates contributions for genres shared by multiple titles", () => {
    const engagement = [
      createTitleEngagement("movie-1", 8),
      createTitleEngagement("movie-2", 6),
    ];

    const mediaGenres: TasteDnaMediaGenres = [
      {
        id: "movie-1",
        genres: [
          { genre: { id: "g1", name: "Action", slug: "action" } },
          { genre: { id: "g2", name: "Thriller", slug: "thriller" } },
        ],
      },
      {
        id: "movie-2",
        genres: [
          { genre: { id: "g1", name: "Action", slug: "action" } },
          { genre: { id: "g3", name: "Drama", slug: "drama" } },
        ],
      },
    ];

    const result = calculateGenreEngagement(
      engagement,
      mediaGenres,
    );

    expect(result).toHaveLength(3);
    expect(result.find((genre) => genre.slug === "action")?.score)
      .toBe(7);
    expect(result.find((genre) => genre.slug === "thriller")?.score)
      .toBe(4);
    expect(result.find((genre) => genre.slug === "drama")?.score)
      .toBe(3);
  });

  it("excludes titles without genre associations", () => {
    const engagement = [
      createTitleEngagement("movie-1", 8),
    ];

    const mediaGenres: TasteDnaMediaGenres = [
      {
        id: "movie-1",
        genres: [],
      },
    ];

    const result = calculateGenreEngagement(
      engagement,
      mediaGenres,
    );

    expect(result).toEqual([]);
  });

  it("ignores media records without matching engagement", () => {
    const mediaGenres: TasteDnaMediaGenres = [
      {
        id: "movie-1",
        genres: [
          { genre: { id: "g1", name: "Action", slug: "action" } },
        ],
      },
    ];

    const result = calculateGenreEngagement([], mediaGenres);

    expect(result).toEqual([]);
  });

  it("does not create genre scores for zero engagement", () => {
    const engagement = [
      createTitleEngagement("movie-1", 0),
    ];

    const mediaGenres: TasteDnaMediaGenres = [
      {
        id: "movie-1",
        genres: [
          { genre: { id: "g1", name: "Action", slug: "action" } },
        ],
      },
    ];

    const result = calculateGenreEngagement(
      engagement,
      mediaGenres,
    );

    expect(result).toEqual([]);
  });
});
