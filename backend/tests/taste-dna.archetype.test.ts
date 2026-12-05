
import { describe, expect, it } from "vitest";

import {
  calculateEligibleTitleIds,
  calculateTasteDnaArchetype,
} from "../src/modules/taste-dna/taste-dna.archetype";

import type { GenreEngagement } from "../src/modules/taste-dna/taste-dna.calculator";

import type {
  TasteDnaActivityRecords,
  TasteDnaMediaGenres,
} from "../src/modules/taste-dna/taste-dna.repository";

/* =========================================================
   Test fixtures
========================================================= */

function createActivity(
  watchedCount = 5,
  ratedIds: string[] = [],
  reviewedIds: string[] = [],
  watchlistIds: string[] = [],
): TasteDnaActivityRecords {
  return {
    watchHistory: Array.from(
      { length: watchedCount },
      (_, index) => ({
        mediaItemId: `title-${index + 1}`,
        watchCount: 1,
      }),
    ),
    ratings: ratedIds.map((mediaItemId) => ({
      mediaItemId,
      value: 4,
    })),
    reviews: reviewedIds.map((mediaItemId) => ({
      mediaItemId,
    })),
    activeWatchlist: watchlistIds.map((mediaItemId) => ({
      mediaItemId,
    })),
  } as TasteDnaActivityRecords;
}

function createGenreEngagement(
  genres: Array<{
    slug: string;
    name: string;
    score: number;
  }>,
): GenreEngagement[] {
  return genres.map((genre, index) => ({
    genreId: `genre-${index + 1}`,
    ...genre,
  }));
}

function createMediaGenres(
  years: Array<number | null>,
): TasteDnaMediaGenres {
  return years.map((year, index) => ({
    id: `title-${index + 1}`,
    year,
    genres: [],
  })) as TasteDnaMediaGenres;
}

/* =========================================================
   Eligible title calculation
========================================================= */

describe("calculateEligibleTitleIds", () => {
  it("counts distinct watched titles", () => {
    const activity = createActivity(5);

    expect(
      calculateEligibleTitleIds(activity).size,
    ).toBe(5);
  });

  it("includes rated titles that have not been watched", () => {
    const activity = createActivity(
      3,
      ["rated-only-1", "rated-only-2"],
    );

    const eligible = calculateEligibleTitleIds(activity);

    expect(eligible.size).toBe(5);
    expect(eligible.has("rated-only-1")).toBe(true);
  });

  it("does not count review-only or watchlist-only titles", () => {
    const activity = createActivity(
      3,
      [],
      ["review-only"],
      ["watchlist-only"],
    );

    expect(
      calculateEligibleTitleIds(activity).size,
    ).toBe(3);
  });

  it("does not double-count titles that are both watched and rated", () => {
    const activity = createActivity(
      5,
      ["title-1", "title-2"],
    );

    expect(
      calculateEligibleTitleIds(activity).size,
    ).toBe(5);
  });
});

/* =========================================================
   Archetype classification
========================================================= */

describe("calculateTasteDnaArchetype", () => {
  it("returns BUILDING_DNA below five eligible titles", () => {
    const result = calculateTasteDnaArchetype(
      createActivity(4),
      createGenreEngagement([
        {
          slug: "action",
          name: "Action",
          score: 10,
        },
      ]),
      createMediaGenres([2020, 2021, 2022, 2023]),
      2026,
    );

    expect(result).toMatchObject({
      status: "BUILDING_DNA",
      primaryArchetype: null,
      secondaryArchetype: null,
      confidence: "LOW",
      eligibleTitleCount: 4,
      scores: [],
    });
  });

  it("classifies a user after five eligible titles", () => {
    const result = calculateTasteDnaArchetype(
      createActivity(5),
      createGenreEngagement([
        {
          slug: "action",
          name: "Action",
          score: 10,
        },
      ]),
      createMediaGenres([
        2020, 2021, 2022, 2023, 2024,
      ]),
      2026,
    );

    expect(result.status).toBe("READY");
    expect(result.primaryArchetype).not.toBeNull();
    expect(result.eligibleTitleCount).toBe(5);
  });

  it("calculates scores for all eight archetypes", () => {
    const result = calculateTasteDnaArchetype(
      createActivity(5),
      createGenreEngagement([
        {
          slug: "action",
          name: "Action",
          score: 10,
        },
      ]),
      createMediaGenres([
        2020, 2021, 2022, 2023, 2024,
      ]),
      2026,
    );

    expect(result.scores).toHaveLength(8);

    expect(
      result.scores.map((score) => score.id),
    ).toEqual(
      expect.arrayContaining([
        "MIND_BENDER",
        "CINEPHILE",
        "VISIONARY",
        "DARK_OBSERVER",
        "HEART_COLLECTOR",
        "WORLD_EXPLORER",
        "ADVENTURER",
        "NOSTALGIC_SOUL",
      ]),
    );
  });

  it("selects Adventurer for strong action engagement", () => {
    const result = calculateTasteDnaArchetype(
      createActivity(5),
      createGenreEngagement([
        {
          slug: "action",
          name: "Action",
          score: 10,
        },
      ]),
      createMediaGenres([
        2020, 2021, 2022, 2023, 2024,
      ]),
      2026,
    );

    expect(
      result.primaryArchetype?.id,
    ).toBe("ADVENTURER");
  });
});

/* =========================================================
   Diversity bonus
========================================================= */

describe("archetype diversity bonus", () => {
  it("awards diversity bonuses only to Cinephile and World Explorer", () => {
    const result = calculateTasteDnaArchetype(
      createActivity(5),
      createGenreEngagement([
        {
          slug: "action",
          name: "Action",
          score: 50,
        },
        {
          slug: "documentary",
          name: "Documentary",
          score: 50,
        },
      ]),
      createMediaGenres([
        2020, 2021, 2022, 2023, 2024,
      ]),
      2026,
    );

    const cinephile = result.scores.find(
      (score) => score.id === "CINEPHILE",
    );

    const worldExplorer = result.scores.find(
      (score) => score.id === "WORLD_EXPLORER",
    );

    const adventurer = result.scores.find(
      (score) => score.id === "ADVENTURER",
    );

    expect(cinephile?.diversityBonus).toBe(2);
    expect(worldExplorer?.diversityBonus).toBe(2);
    expect(adventurer?.diversityBonus).toBe(0);
  });

  it("does not award diversity points for genres below five percent", () => {
    const result = calculateTasteDnaArchetype(
      createActivity(5),
      createGenreEngagement([
        {
          slug: "action",
          name: "Action",
          score: 96,
        },
        {
          slug: "documentary",
          name: "Documentary",
          score: 4,
        },
      ]),
      createMediaGenres([
        2020, 2021, 2022, 2023, 2024,
      ]),
      2026,
    );

    const cinephile = result.scores.find(
      (score) => score.id === "CINEPHILE",
    );

    expect(cinephile?.diversityBonus).toBe(1);
  });
});

/* =========================================================
   Nostalgia bonus
========================================================= */

describe("archetype nostalgia bonus", () => {
  it("awards Nostalgic Soul points for titles at least ten years old", () => {
    const result = calculateTasteDnaArchetype(
      createActivity(5),
      createGenreEngagement([
        {
          slug: "history",
          name: "History",
          score: 10,
        },
      ]),
      createMediaGenres([
        2010, 2012, 2014, 2016, 2024,
      ]),
      2026,
    );

    const nostalgicSoul = result.scores.find(
      (score) => score.id === "NOSTALGIC_SOUL",
    );

    expect(nostalgicSoul?.nostalgiaBonus).toBe(8);
  });

  it("does not award nostalgia points when release years are missing", () => {
  const result = calculateTasteDnaArchetype(
    createActivity(5),
    createGenreEngagement([
      {
        slug: "history",
        name: "History",
        score: 10,
      },
    ]),
    createMediaGenres([
      null, null, null, null, null,
    ]),
    2026,
  );

  const nostalgicSoul = result.scores.find(
    (score) => score.id === "NOSTALGIC_SOUL",
  );

  expect(nostalgicSoul?.nostalgiaBonus).toBe(0);
});

  it("uses the supplied reference year", () => {
    const result = calculateTasteDnaArchetype(
      createActivity(5),
      createGenreEngagement([
        {
          slug: "history",
          name: "History",
          score: 10,
        },
      ]),
      createMediaGenres([
        2010, 2012, 2014, 2016, 2024,
      ]),
      2030,
    );

    const nostalgicSoul = result.scores.find(
      (score) => score.id === "NOSTALGIC_SOUL",
    );

    expect(nostalgicSoul?.nostalgiaBonus).toBe(8);
  });
});

/* =========================================================
   Secondary archetype and confidence
========================================================= */

describe("secondary archetype and confidence", () => {
  const actionGenres = createGenreEngagement([
    {
      slug: "action",
      name: "Action",
      score: 10,
    },
  ]);

  const media = createMediaGenres([
    2020, 2021, 2022, 2023, 2024,
  ]);

  it("returns a secondary archetype when the score margin is within ten", () => {
  const result = calculateTasteDnaArchetype(
    createActivity(5),
    createGenreEngagement([
      {
        slug: "drama",
        name: "Drama",
        score: 2,
      },
      {
        slug: "history",
        name: "History",
        score: 1,
      },
    ]),
    media,
    2026,
  );

  expect(result.secondaryArchetype).not.toBeNull();

  expect(
    result.primaryArchetype!.score -
      result.secondaryArchetype!.score,
  ).toBeLessThanOrEqual(10);
});

  it("returns LOW confidence with fewer than ten eligible titles", () => {
    const result = calculateTasteDnaArchetype(
      createActivity(5),
      actionGenres,
      media,
      2026,
    );

    expect(result.confidence).toBe("LOW");
  });

  it("returns MEDIUM confidence with at least ten titles and a sufficient margin", () => {
    const result = calculateTasteDnaArchetype(
      createActivity(10),
      actionGenres,
      createMediaGenres(Array(10).fill(2020)),
      2026,
    );

    expect(result.confidence).toBe("MEDIUM");
  });

  it("returns HIGH confidence with at least twenty titles and a sufficient margin", () => {
    const result = calculateTasteDnaArchetype(
      createActivity(20),
      actionGenres,
      createMediaGenres(Array(20).fill(2020)),
      2026,
    );

    expect(result.confidence).toBe("HIGH");
  });
});

/* =========================================================
   Determinism and validation
========================================================= */

describe("archetype determinism and validation", () => {
  it("uses alphabetical archetype ID order for tied scores", () => {
    const result = calculateTasteDnaArchetype(
      createActivity(5),
      [],
      createMediaGenres([
        2020, 2020, 2020, 2020, 2020,
      ]),
      2026,
    );

    expect(
      result.primaryArchetype?.id,
    ).toBe("ADVENTURER");
  });

  it("returns identical scores for identical inputs", () => {
    const activity = createActivity(5);

    const genres = createGenreEngagement([
      {
        slug: "science-fiction",
        name: "Science Fiction",
        score: 10,
      },
    ]);

    const media = createMediaGenres([
      2020, 2021, 2022, 2023, 2024,
    ]);

    const first = calculateTasteDnaArchetype(
      activity,
      genres,
      media,
      2026,
    );

    const second = calculateTasteDnaArchetype(
      activity,
      genres,
      media,
      2026,
    );

    expect(first).toEqual(second);
  });

  it("rejects an invalid reference year", () => {
    expect(() =>
      calculateTasteDnaArchetype(
        createActivity(5),
        [],
        createMediaGenres([
          2020, 2020, 2020, 2020, 2020,
        ]),
        1700,
      ),
    ).toThrow("Invalid archetype reference year.");
  });
});
