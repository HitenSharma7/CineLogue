
import type { Request, Response, NextFunction } from "express";
import { getAuth } from "@clerk/express";

import { prisma } from "../config/prisma";

/**
 * Maps a verified Clerk identity to an internal CineLogue user.
 *
 * Public requests continue even if the user has not registered
 * in the CineLogue database.
 *
 * Protected controller methods enforce authentication by checking
 * res.locals.authenticatedUserId.
 */
export async function resolveAuthenticatedUser(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { isAuthenticated, userId } = getAuth(req);

    if (!isAuthenticated || !userId) {
      next();
      return;
    }

    const user = await prisma.user.findUnique({
      where: { clerkId: userId },
      select: { id: true },
    });

    if (user) {
      res.locals.authenticatedUserId = user.id;
    }

    next();
  } catch (error) {
    next(error);
  }
}
