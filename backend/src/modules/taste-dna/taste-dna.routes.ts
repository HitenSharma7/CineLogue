
import { Router } from "express";
import { validate } from "../../middleware/validate";
import { requireCineLogueUser } from "../../middleware/clerkAuth";

import {
  getMyTasteDna,
  getMyTasteDnaStats,
  getUserTasteDna,
  updateMyTasteDnaPrivacy,
} from "./taste-dna.controller";

import {
  tasteDnaUsernameParamsSchema,
  updateTasteDnaPrivacyBodySchema,
} from "./taste-dna.validation";

const router = Router();

// Current user's Taste DNA profile
router.get("/me", requireCineLogueUser, getMyTasteDna);

// Current user's Taste DNA statistics
router.get("/me/stats", requireCineLogueUser, getMyTasteDnaStats);

// Public user's Taste DNA profile
router.get(
  "/users/:username",
  validate({ params: tasteDnaUsernameParamsSchema }),
  getUserTasteDna,
);

// Update current user's Taste DNA privacy
router.patch(
  "/me/privacy",
  requireCineLogueUser,
  validate({ body: updateTasteDnaPrivacyBodySchema }),
  updateMyTasteDnaPrivacy,
);

export default router;
