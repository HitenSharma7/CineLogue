import { clerkMiddleware, getAuth } from "@clerk/express";
import type { RequestHandler } from "express";
import { env } from "../config/env";
import { getPrismaClient } from "../lib/prisma";
import { AppError } from "../utils/AppError";

const clerkConfigured = Boolean(env.CLERK_PUBLISHABLE_KEY && env.CLERK_SECRET_KEY);
const clerkVerifier = clerkConfigured
  ? clerkMiddleware({
      publishableKey: env.CLERK_PUBLISHABLE_KEY,
      secretKey: env.CLERK_SECRET_KEY,
    })
  : null;

/**
 * Runs before other Express middleware. Public API routes remain usable
 * without Clerk keys; protected routes fail closed with a clear 503.
 */
export const clerkSession: RequestHandler = (req, res, next) => {
  res.locals.clerkConfigured = clerkConfigured;
  if (!clerkVerifier) {
    next();
    return;
  }
  clerkVerifier(req, res, next);
};

function getVerifiedClerkId(
  req: Parameters<RequestHandler>[0],
  res: Parameters<RequestHandler>[1],
): string {
  if (!res.locals.clerkConfigured) {
    throw new AppError(
      503,
      "AUTH_NOT_CONFIGURED",
      "Authentication is not configured on the API server.",
    );
  }

  const { isAuthenticated, userId } = getAuth(req);
  if (!isAuthenticated || !userId) {
    throw new AppError(401, "UNAUTHORIZED", "A valid sign-in is required.");
  }
  return userId;
}

/** Resolves the verified Clerk subject to CineLogue's internal UUID. */
export const requireCineLogueUser: RequestHandler = async (req, res, next) => {
  const clerkId = getVerifiedClerkId(req, res);
  const user = await getPrismaClient().user.findUnique({
    where: { clerkId },
    select: { id: true },
  });

  if (!user) {
    next(new AppError(409, "PROFILE_INCOMPLETE", "Complete your CineLogue profile first."));
    return;
  }

  res.locals.clerkId = clerkId;
  res.locals.authenticatedUserId = user.id;
  next();
};

/** Authentication-only guard for profile bootstrap, before a DB User exists. */
export const requireClerkIdentity: RequestHandler = (req, res, next) => {
  try {
    res.locals.clerkId = getVerifiedClerkId(req, res);
    next();
  } catch (error) {
    next(error);
  }
};
