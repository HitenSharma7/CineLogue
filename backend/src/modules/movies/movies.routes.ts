import { Router } from "express";

import { validate } from "../../middleware/validate";

import {
  searchQuerySchema,
  titleIdParamsSchema,
  titleDetailsQuerySchema,
  discoveryQuerySchema,
} from "./movies.validation";

import {
  searchMovies,
  getMovieDetails,
  getTrending,
  getPopular,
  getAnticipated,
  getHindiHits,
} from "./movies.controller";

const router = Router();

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

router.get(
  "/search",
  validate({
    query: searchQuerySchema,
  }),
  searchMovies,
);

router.get(
  "/:id",
  validate({
    params: titleIdParamsSchema,
    query: titleDetailsQuerySchema,
  }),
  getMovieDetails,
);

export default router;