import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

type PrismaGlobal = typeof globalThis & {
  __cineloguePrisma?: PrismaClient;
};

/**
 * Lazily creates one Prisma 7 client for the process.
 *
 * The server can start before DATABASE_URL is configured.
 * The first database-backed operation fails with a clear
 * configuration error if the connection string is missing.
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

  // Cache in every environment so requests never create extra pools.
  globalForPrisma.__cineloguePrisma = client;

  return client;
}
