
import { Router } from "express";

import { validate } from "../../middleware/validate";

import {
  searchQuerySchema,
  titleIdParamsSchema,
  titleDetailsQuerySchema,
  discoveryQuerySchema,
  genreParamsSchema,
  hiddenGemsQuerySchema,
  genreQuerySchema,
} from "./movies.validation";

import {
  searchMovies,
  getMovieDetails,
  getTrending,
  getPopular,
  getAnticipated,
  getGenres,
  getTitlesByGenre,
  getHindiHits,
  getHiddenGems,
} from "./movies.controller";

const router = Router();

// Genre catalogue
router.get(
  "/genres",
  validate({
    query: genreQuerySchema,
  }),
  getGenres,
);

// Titles belonging to a specific genre
router.get(
  "/genres/:slug/titles",
  validate({
    params: genreParamsSchema,
    query: genreQuerySchema,
  }),
  getTitlesByGenre,
);

// Discovery
router.get(
  "/discovery/trending",
  validate({ query: discoveryQuerySchema }),
  getTrending,
);

router.get(
  "/discovery/popular",
  validate({ query: discoveryQuerySchema }),
  getPopular,
);

router.get(
  "/discovery/anticipated",
  validate({ query: discoveryQuerySchema }),
  getAnticipated,
);
router.get(
  "/discovery/hindi",
  validate({ query: discoveryQuerySchema }),
  getHindiHits,
);

// Hidden Gems
router.get(
  "/discovery/hidden-gems",
  validate({ query: hiddenGemsQuerySchema }),
  getHiddenGems,
);

// Search
router.get(
  "/search",
  validate({
    query: searchQuerySchema,
  }),
  searchMovies,
);

// Details — keep this dynamic route last
router.get(
  "/:id",
  validate({
    params: titleIdParamsSchema,
    query: titleDetailsQuerySchema,
  }),
  getMovieDetails,
);

export default router;
