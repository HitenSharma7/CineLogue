import { Router } from "express";
import { validate } from "../../middleware/validate";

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
router.get("/me", getMyTasteDna);

// Current user's Taste DNA statistics
router.get("/me/stats", getMyTasteDnaStats);

// Public user's Taste DNA profile (subject to privacy settings)
router.get(
  "/users/:username",
  validate({
    params: tasteDnaUsernameParamsSchema,
  }),
  getUserTasteDna,
);

// Update current user's Taste DNA privacy
router.patch(
  "/me/privacy",
  validate({
    body: updateTasteDnaPrivacyBodySchema,
  }),
  updateMyTasteDnaPrivacy,
);

export default router;