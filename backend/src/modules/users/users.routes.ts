import { Router } from "express";
import { requireCineLogueUser } from "../../middleware/clerkAuth";
import { validate } from "../../middleware/validate";
import {
  checkUsername, getMe, getPublicProfile, getUserRatings, getUserReviews,
  getUserStats, searchUsers, updateMe,
} from "./users.controller";
import { paginationQuerySchema, searchQuerySchema, updateProfileSchema, usernameParamsSchema } from "./users.validation";

const router = Router();

router.get("/me", requireCineLogueUser, getMe);
router.patch("/me", requireCineLogueUser, validate({ body: updateProfileSchema }), updateMe);
router.get("/username-availability/:username", requireCineLogueUser, validate({ params: usernameParamsSchema }), checkUsername);

// Discovery is public read-only. Friendship state/actions stay in the friendships module.
router.get("/search", validate({ query: searchQuerySchema }), searchUsers);
router.get("/:username/stats", validate({ params: usernameParamsSchema }), getUserStats);
router.get("/:username/reviews", validate({ params: usernameParamsSchema, query: paginationQuerySchema }), getUserReviews);
router.get("/:username/ratings", validate({ params: usernameParamsSchema, query: paginationQuerySchema }), getUserRatings);
router.get("/:username", validate({ params: usernameParamsSchema }), getPublicProfile);

export default router;
