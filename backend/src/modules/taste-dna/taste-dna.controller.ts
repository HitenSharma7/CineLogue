
import type { RequestHandler } from "express";

import { getValidated } from "../../middleware/validate";
import { AppError } from "../../utils/AppError";

import {
  fetchMyTasteDnaProfile,
  fetchMyTasteDnaStats,
  fetchPublicTasteDnaProfile,
  updateTasteDnaPrivacy,
} from "./taste-dna.service";

/* =========================================================
   Controller input types
========================================================= */

type UsernameParams = {
  username: string;
};

type UpdatePrivacyBody = {
  tasteDnaPublic: boolean;
};

/* =========================================================
   Authentication helpers
========================================================= */

/**
 * Returns the internal User UUID resolved from Clerk.
 *
 * Protected endpoints must use this helper.
 * Never accept the owner's user ID from request input.
 */
function getAuthenticatedUserId(
  res: Parameters<RequestHandler>[1],
): string {
  const userId = res.locals.authenticatedUserId;

  if (typeof userId !== "string" || userId.length === 0) {
    throw new AppError(
      401,
      "UNAUTHORIZED",
      "Authentication is required.",
    );
  }

  return userId;
}

/**
 * Returns the authenticated user's internal UUID when available.
 * Public endpoints can be accessed without authentication.
 */
function getOptionalAuthenticatedUserId(
  res: Parameters<RequestHandler>[1],
): string | null {
  const userId = res.locals.authenticatedUserId;

  return typeof userId === "string" && userId.length > 0
    ? userId
    : null;
}

/* =========================================================
   Get my Taste DNA profile
========================================================= */

export const getMyTasteDna: RequestHandler = async (_req, res) => {
  const userId = getAuthenticatedUserId(res);

  const result = await fetchMyTasteDnaProfile(userId);

  res.status(200).json({
    success: true,
    data: result,
  });
};

/* =========================================================
   Get my Taste DNA statistics
========================================================= */

export const getMyTasteDnaStats: RequestHandler = async (
  _req,
  res,
) => {
  const userId = getAuthenticatedUserId(res);

  const result = await fetchMyTasteDnaStats(userId);

  res.status(200).json({
    success: true,
    data: result,
  });
};

/* =========================================================
   Get another user's Taste DNA profile
========================================================= */

export const getUserTasteDna: RequestHandler = async (_req, res) => {
  const params = getValidated<UsernameParams>(
    res,
    "params",
  );

  const currentUserId = getOptionalAuthenticatedUserId(res);

  const result = await fetchPublicTasteDnaProfile(
    params.username,
    currentUserId,
  );

  res.status(200).json({
    success: true,
    data: result,
  });
};

/* =========================================================
   Update my Taste DNA privacy
========================================================= */

export const updateMyTasteDnaPrivacy: RequestHandler = async (
  _req,
  res,
) => {
  const userId = getAuthenticatedUserId(res);

  const body = getValidated<UpdatePrivacyBody>(
    res,
    "body",
  );

  const result = await updateTasteDnaPrivacy(
    userId,
    body.tasteDnaPublic,
  );

  res.status(200).json({
    success: true,
    data: result,
  });
};
