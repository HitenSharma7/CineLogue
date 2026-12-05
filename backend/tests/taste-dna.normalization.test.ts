
import { describe, expect, it } from "vitest";
import {
  calculateTopGenrePreferences,
} from "../src/modules/taste-dna/taste-dna.calculator";
import type {
  GenreEngagement,
} from "../src/modules/taste-dna/taste-dna.calculator";

describe("calculateTopGenrePreferences", () => {
  const genres: GenreEngagement[] = [
    { genreId: "g1", name: "Action", slug: "action", score: 40 },
    { genreId: "g2", name: "Drama", slug: "drama", score: 30 },
    { genreId: "g3", name: "Comedy", slug: "comedy", score: 20 },
    { genreId: "g4", name: "Thriller", slug: "thriller", score: 10 },
  ];

  it("converts raw scores into percentages", () => {
    const result = calculateTopGenrePreferences(genres);

    expect(result.map((genre) => genre.percentage)).toEqual([
      40, 30, 20, 10,
    ]);
  });

  it("sorts genres by descending percentage", () => {
    const result = calculateTopGenrePreferences([
      genres[1],
      genres[3],
      genres[0],
      genres[2],
    ]);

    expect(result.map((genre) => genre.slug)).toEqual([
      "action",
      "drama",
      "comedy",
      "thriller",
    ]);
  });

  it("returns no more than five genres", () => {
    const sixGenres: GenreEngagement[] = Array.from(
      { length: 6 },
      (_, index) => ({
        genreId: `g${index}`,
        name: `Genre ${index}`,
        slug: `genre-${index}`,
        score: 10 + index,
      }),
    );

    expect(calculateTopGenrePreferences(sixGenres)).toHaveLength(5);
  });

  it("uses alphabetical slug order to break equal-score ties", () => {
    const result = calculateTopGenrePreferences([
      { genreId: "g1", name: "Drama", slug: "drama", score: 5 },
      { genreId: "g2", name: "Action", slug: "action", score: 5 },
    ]);

    expect(result.map((genre) => genre.slug)).toEqual([
      "action",
      "drama",
    ]);
  });

  it("returns an empty array for empty input", () => {
    expect(calculateTopGenrePreferences([])).toEqual([]);
  });

  it("returns an empty array when total score is zero", () => {
    expect(
      calculateTopGenrePreferences([
        { genreId: "g1", name: "Action", slug: "action", score: 0 },
      ]),
    ).toEqual([]);
  });

  it("preserves percentages relative to all genres before limiting to five", () => {
    const sixGenres: GenreEngagement[] = Array.from(
      { length: 6 },
      (_, index) => ({
        genreId: `g${index}`,
        name: `Genre ${index}`,
        slug: `genre-${index}`,
        score: 10,
      }),
    );

    const result = calculateTopGenrePreferences(sixGenres);

    expect(result).toHaveLength(5);
    expect(
  result.every(
    (genre) =>
      Math.abs(genre.percentage - 100 / 6) < 0.000001,
  ),
).toBe(true);
  });
});
