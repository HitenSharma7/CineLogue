import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

type PrismaGlobal = typeof globalThis & {
  __cineloguePrisma?: PrismaClient;
};

/**
 * Lazily creates one Prisma 7 client for the process.
 *
 * Keeping initialization lazy lets non-database API routes and
 * the development server start before DATABASE_URL is configured.
 * The first database operation will fail with a clear configuration
 * error if the connection string is missing.
 */
export function getPrismaClient(): PrismaClient {
  const globalForPrisma = globalThis as PrismaGlobal;

  if (globalForPrisma.__cineloguePrisma) {
    return globalForPrisma.__cineloguePrisma;
  }

  const connectionString = process.env.DATABASE_URL?.trim();

  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is required before using database-backed features.",
    );
  }

  const client = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });

  if (process.env.NODE_ENV !== "production") {
    globalForPrisma.__cineloguePrisma = client;
  }

  return client;
}
