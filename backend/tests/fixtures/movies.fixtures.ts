
/**
 * Synthetic fixtures for Trakt movie mapper tests.
 * These model Trakt's search response envelope.
 */

export const validMovieFixtures = [
  {
    name: "Hindi cinema — Dhurandhar-style title",
    raw: {
      type: "movie",
      score: 7.5,
      movie: {
        ids: { imdb: "tt1234567", tmdb: 12345 },
        title: "Dhurandhar",
        year: 2025,
        images: {
          poster: ["https://example.com/posters/dhurandhar.jpg"],
        },
      },
    },
  },
  {
    name: "Punjabi cinema — Unicode and punctuation",
    raw: {
      type: "movie",
      score: 7.1,
      movie: {
        ids: { tmdb: 23456 },
        title: "ਚੱਲ ਮੇਰਾ ਪੁੱਤ ੩",
        year: 2021,
        images: {
          poster: ["https://example.com/posters/punjabi-film.jpg"],
        },
      },
    },
  },
  {
    name: "Tamil cinema",
    raw: {
      type: "movie",
      score: 8.0,
      movie: {
        ids: { tmdb: 34567 },
        title: "பொன்னியின் செல்வன்",
        year: 2022,
        images: {
          poster: ["https://example.com/posters/tamil-film.jpg"],
        },
      },
    },
  },
  {
    name: "Telugu cinema",
    raw: {
      type: "movie",
      score: 8.1,
      movie: {
        ids: { tmdb: 45678 },
        title: "బాహుబలి",
        year: 2015,
        images: {
          poster: ["https://example.com/posters/telugu-film.jpg"],
        },
      },
    },
  },
  {
    name: "Malayalam cinema",
    raw: {
      type: "movie",
      score: 8.0,
      movie: {
        ids: { tmdb: 56789 },
        title: "മഞ്ഞുമ്മൽ ബോയ്സ്",
        year: 2024,
        images: {
          poster: ["https://example.com/posters/malayalam-film.jpg"],
        },
      },
    },
  },
  {
    name: "Hollywood — punctuation and subtitle",
    raw: {
      type: "movie",
      score: 7.2,
      movie: {
        ids: { imdb: "tt0133093", tmdb: 603 },
        title: "The Matrix: Reloaded!",
        year: 2003,
        images: {
          poster: ["https://example.com/posters/matrix.jpg"],
        },
      },
    },
  },
  {
    name: "Anime",
    raw: {
      type: "movie",
      score: 8.6,
      movie: {
        ids: { tmdb: 67890 },
        title: "千と千尋の神隠し",
        year: 2001,
        images: {
          poster: ["https://example.com/posters/anime.jpg"],
        },
      },
    },
  },
  {
    name: "TV series",
    raw: {
      type: "show",
      score: 8.4,
      show: {
        ids: { tmdb: 78901 },
        title: "Example Series",
        year: 2024,
        images: {
          poster: ["https://example.com/posters/series.jpg"],
        },
      },
    },
  },
] as const;

export const malformedMovieFixtures = [
  { name: "null record", raw: null },
  { name: "array instead of record", raw: [] },
  { name: "missing title", raw: { ids: { tmdb: 603 } } },
  { name: "blank title", raw: { ids: { tmdb: 603 }, title: "   " } },
  { name: "missing IDs", raw: { title: "Unknown Movie" } },
  {
    name: "invalid IMDb ID but valid TMDB ID",
    raw: {
      ids: { imdb: "not-an-id", tmdb: 603 },
      title: "Example Movie",
    },
  },
  {
    name: "invalid poster URL",
    raw: {
      ids: { tmdb: 603 },
      title: "Example Movie",
      images: { poster: ["javascript:alert(1)"] },
    },
  },
  {
    name: "out-of-range score",
    raw: { ids: { tmdb: 603 }, title: "Example Movie" },
    score: 100,
  },
  {
    name: "impossible year",
    raw: { ids: { tmdb: 603 }, title: "Example Movie", year: 2500 },
  },
] as const;
