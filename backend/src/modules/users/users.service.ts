import { prisma } from "../../config/prisma";
import { AppError } from "../../utils/AppError";
import type { RegisterUserBody } from "./users.validation";

const userSelect = {
  id: true,
  clerkId: true,
  username: true,
  displayName: true,
  avatarUrl: true,
  bio: true,
  createdAt: true,
  updatedAt: true,
} as const;

function isPrismaUniqueError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2002"
  );
}

export async function registerUser(
  clerkId: string,
  data: RegisterUserBody,
) {
  const existingUser = await prisma.user.findUnique({
    where: { clerkId },
    select: userSelect,
  });

  // Registration is idempotent for an existing Clerk account.
  if (existingUser) {
    return existingUser;
  }

  try {
    return await prisma.user.create({
      data: {
        clerkId,
        username: data.username,
        displayName: data.displayName,
      },
      select: userSelect,
    });
  } catch (error) {
    if (isPrismaUniqueError(error)) {
      // Handle a possible concurrent registration for the same Clerk account.
      const userByClerkId = await prisma.user.findUnique({
        where: { clerkId },
        select: userSelect,
      });

      if (userByClerkId) {
        return userByClerkId;
      }

      throw new AppError(
        409,
        "USERNAME_TAKEN",
        "This username is already in use.",
      );
    }

    throw error;
  }
}