
import express, { type Request, type Response } from "express";
import cors from "cors";
import helmet from "helmet";
import { randomUUID } from "node:crypto";

import { clerkSession } from "./middleware/clerkAuth";
import { notFoundHandler } from "./middleware/notFound";
import { errorHandler } from "./middleware/errorHandler";

import { getPrismaClient } from "./lib/prisma";

import tasteDnaRoutes from "./modules/taste-dna/taste-dna.routes";
import moviesRoutes from "./modules/movies/movies.routes";
import vaultRoutes from "./modules/vault/vault.routes";
import imagesRoutes from "./modules/images/images.routes";
import reviewsRoutes from "./modules/reviews/reviews.routes";
import authRoutes from "./modules/auth/auth.routes";
import usersRoutes from "./modules/users/users.routes";
import socialRoutes from "./modules/social/social.routes";
import watchlistRoutes from "./modules/watchlist/watchlist.routes";
import watchHistoryRoutes from "./modules/watchHistory/watchHistory.routes";
import notificationsRoutes from "./modules/notifications/notifications.routes";

const app = express();

/* =========================================================
   Application configuration
========================================================= */

app.disable("x-powered-by");

/* =========================================================
   Security middleware
========================================================= */

app.use(helmet());

/*
  Configure CORS through the CORS_ORIGIN environment variable
  when deploying.

  Example:
  CORS_ORIGIN=http://localhost:8081,https://cinelogue.app

  If CORS_ORIGIN is not configured, development requests are
  allowed. Production should have an explicit allowlist.
*/

const allowedOrigins = process.env.CORS_ORIGIN
  ?.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin:
      allowedOrigins && allowedOrigins.length > 0
        ? allowedOrigins
        : process.env.NODE_ENV !== "production",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-Request-ID",
    ],
    exposedHeaders: ["X-Request-ID"],
  }),
);

// Run Clerk after CORS so browser preflight requests are handled correctly.
app.use(clerkSession);

/* =========================================================
   Request identification
========================================================= */

app.use((req, res, next) => {
  const requestId = randomUUID();

  res.setHeader("X-Request-ID", requestId);

  next();
});

/* =========================================================
   Request parsing
========================================================= */

app.use(express.json({ limit: "10kb" }));

app.use(
  express.urlencoded({
    extended: false,
    limit: "10kb",
  }),
);

/* =========================================================
   Health checks
========================================================= */

// Checks whether the API process is running.
app.get("/health", (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    status: "healthy",
    service: "cinelogue-api",
    timestamp: new Date().toISOString(),
  });
});

// Checks whether the API and PostgreSQL database are ready.
app.get("/ready", async (_req: Request, res: Response) => {
  try {
    await getPrismaClient().$queryRaw`SELECT 1`;

    return res.status(200).json({
      success: true,
      status: "ready",
      database: "connected",
      service: "cinelogue-api",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Readiness check failed:", error);

    return res.status(503).json({
      success: false,
      status: "not_ready",
      database: "disconnected",
      service: "cinelogue-api",
      timestamp: new Date().toISOString(),
    });
  }
});

/* =========================================================
   API routes
========================================================= */

const API_VERSION = "/api/v1";

app.use(`${API_VERSION}/movies`, moviesRoutes);
app.use(`${API_VERSION}/vault`, vaultRoutes);
app.use(`${API_VERSION}/images`, imagesRoutes);
app.use(`${API_VERSION}/reviews`, reviewsRoutes);
app.use(`${API_VERSION}/auth`, authRoutes);
app.use(`${API_VERSION}/users`, usersRoutes);
app.use(`${API_VERSION}/social`, socialRoutes);
app.use(`${API_VERSION}/watchlist`, watchlistRoutes);
app.use(`${API_VERSION}/watch-history`, watchHistoryRoutes);
app.use(`${API_VERSION}/notifications`, notificationsRoutes);
app.use(`${API_VERSION}/taste-dna`, tasteDnaRoutes);

/* =========================================================
   Error handling
   These must remain LAST.
========================================================= */

app.use(notFoundHandler);

app.use(errorHandler);

export default app;
