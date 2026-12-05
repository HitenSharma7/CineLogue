import { clerkMiddleware, getAuth } from "@clerk/express";
import type { RequestHandler } from "express";
import { getPrismaClient } from "../lib/prisma";
import { AppError } from "../utils/AppError";

/** Verifies Clerk session JWTs. Apply only to routes that need authentication. */
export const clerkSession = clerkMiddleware();

/** Resolves the verified Clerk subject to CineLogue's internal UUID. */
export const requireCineLogueUser: RequestHandler = async (req, res, next) => {
  const { isAuthenticated, userId } = getAuth(req);

  if (!isAuthenticated || !userId) {
    next(new AppError(401, "UNAUTHORIZED", "A valid sign-in is required."));
    return;
  }

  const user = await getPrismaClient().user.findUnique({
    where: { clerkId: userId },
    select: { id: true },
  });

  if (!user) {
    next(new AppError(409, "PROFILE_INCOMPLETE", "Complete your CineLogue profile first."));
    return;
  }

  res.locals.clerkId = userId;
  res.locals.authenticatedUserId = user.id;
  next();
};

/** Authentication-only guard for profile bootstrap, before a DB User exists. */
export const requireClerkIdentity: RequestHandler = (req, res, next) => {
  const { isAuthenticated, userId } = getAuth(req);
  if (!isAuthenticated || !userId) {
    next(new AppError(401, "UNAUTHORIZED", "A valid sign-in is required."));
    return;
  }
  res.locals.clerkId = userId;
  next();
};
