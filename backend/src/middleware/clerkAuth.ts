import { clerkMiddleware, getAuth } from "@clerk/express";
import type { RequestHandler } from "express";
import { env } from "../config/env";
import { getPrismaClient } from "../lib/prisma";
import { AppError } from "../utils/AppError";

const clerkConfigured = Boolean(env.CLERK_PUBLISHABLE_KEY && env.CLERK_SECRET_KEY);
const clerkVerifier = clerkConfigured ? clerkMiddleware() : null;

/**
 * Attach verified Clerk auth state before the Express middleware stack.
 * Public routes remain available if Clerk isn't configured; protected
 * routes fail closed with AUTH_NOT_CONFIGURED.
 */
export const clerkSession: RequestHandler = (req, res, next) => {
  res.locals.clerkConfigured = clerkConfigured;

  if (!clerkVerifier) {
    next();
    return;
  }

  clerkVerifier(req, res, next);
};

function verifiedClerkId(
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

/** Resolve verified Clerk subject to CineLogue's internal User UUID. */
export const requireCineLogueUser: RequestHandler = async (req, res, next) => {
  const clerkId = verifiedClerkId(req, res);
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

/**
 * Optional identity resolver for public read endpoints. Anonymous visitors
 * remain anonymous; signed-in users receive their internal CineLogue UUID.
 */
export const optionalCineLogueUser: RequestHandler = async (req, res, next) => {
  if (!res.locals.clerkConfigured) {
    next();
    return;
  }

  try {
    const { isAuthenticated, userId } = getAuth(req);
    if (!isAuthenticated || !userId) {
      next();
      return;
    }

    const user = await getPrismaClient().user.findUnique({
      where: { clerkId: userId },
      select: { id: true },
    });

    if (user) res.locals.authenticatedUserId = user.id;
    next();
  } catch (error) {
    next(error);
  }
};

/** Authenticated identity guard for first-time profile bootstrap. */
export const requireClerkIdentity: RequestHandler = (req, res, next) => {
  try {
    res.locals.clerkId = verifiedClerkId(req, res);
    next();
  } catch (error) {
    next(error);
  }
};
