import express, { type Request, type Response } from "express";
import cors from "cors";
import helmet from "helmet";
import { clerkMiddleware } from "@clerk/express";
import { randomUUID } from "node:crypto";

import { notFoundHandler } from "./middleware/notFound";
import { errorHandler } from "./middleware/errorHandler";
import { resolveAuthenticatedUser } from "./middleware/clerkAuth";

import moviesRoutes from "./modules/movies/movies.routes";
import vaultRoutes from "./modules/vault/vault.routes";
import imagesRoutes from "./modules/images/images.routes";
import reviewsRoutes from "./modules/reviews/reviews.routes";
import usersRoutes from "./modules/users/users.routes";
import tasteDnaRoutes from "./modules/taste-dna/taste-dna.routes";

const app = express();

app.disable("x-powered-by");

// Clerk authentication middleware
app.use(clerkMiddleware());

// Security headers
app.use(helmet());

// CORS configuration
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

// Request ID
app.use((_req, res, next) => {
  res.setHeader("X-Request-ID", randomUUID());
  next();
});

// Body parsing
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: false, limit: "10kb" }));

// Health check
app.get("/health", (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    status: "healthy",
    service: "cinelogue-api",
    timestamp: new Date().toISOString(),
  });
});

// Readiness check
app.get("/ready", (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    status: "ready",
    service: "cinelogue-api",
    timestamp: new Date().toISOString(),
  });
});

// API version
const API_VERSION = "/api/v1";

// Resolve authenticated CineLogue users
app.use(API_VERSION, resolveAuthenticatedUser);

// API routes
app.use(`${API_VERSION}/movies`, moviesRoutes);
app.use(`${API_VERSION}/vault`, vaultRoutes);
app.use(`${API_VERSION}/images`, imagesRoutes);
app.use(`${API_VERSION}/reviews`, reviewsRoutes);
app.use(`${API_VERSION}/users`, usersRoutes);
app.use(`${API_VERSION}/taste-dna`, tasteDnaRoutes);

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

export default app;