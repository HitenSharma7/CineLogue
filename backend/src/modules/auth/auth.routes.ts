import { Router } from "express";
import { z } from "zod";
import { env } from "../../config/env";
import { getPrismaClient } from "../../lib/prisma";
import { requireClerkIdentity } from "../../middleware/clerkAuth";
import { validate, getValidated } from "../../middleware/validate";
import { AppError } from "../../utils/AppError";

const router = Router();

const profileSchema = z.object({
  username: z.string().trim().min(3).max(24)
    .regex(/^[a-zA-Z0-9_]+$/, "Use letters, numbers, and underscores only.")
    .transform((value) => value.toLowerCase()),
  displayName: z.string().trim().min(2).max(40),
}).strict();

type ProfileInput = z.infer<typeof profileSchema>;

async function getVerifiedClerkAvatar(clerkId: string): Promise<string | null> {
  if (!env.CLERK_SECRET_KEY) {
    throw new AppError(503, "AUTH_NOT_CONFIGURED", "Authentication is not configured on the API server.");
  }

  const response = await fetch(`https://api.clerk.com/v1/users/${encodeURIComponent(clerkId)}`, {
    headers: { Authorization: `Bearer ${env.CLERK_SECRET_KEY}`, Accept: "application/json" },
    signal: AbortSignal.timeout(5000),
  });

  if (!response.ok) {
    throw new AppError(502, "CLERK_PROFILE_UNAVAILABLE", "Could not verify your profile image with the identity provider.");
  }

  const data: unknown = await response.json();
  if (!data || typeof data !== "object" || !("image_url" in data) || typeof data.image_url !== "string") {
    return null;
  }

  try {
    const image = new URL(data.image_url);
    if (image.protocol !== "https:" || image.hostname !== "img.clerk.com" || image.username || image.password) return null;
    return image.toString();
  } catch {
    return null;
  }
}

router.use(requireClerkIdentity);

/** Return the CineLogue profile for the verified Clerk identity, if it exists. */
router.get("/me", async (_req, res) => {
  const clerkId = res.locals.clerkId as string;
  const user = await getPrismaClient().user.findUnique({
    where: { clerkId },
    select: { id: true, username: true, displayName: true, avatarUrl: true, bio: true, createdAt: true },
  });
  res.status(200).json({ success: true, data: { profile: user } });
});

/** Create a local profile using avatar metadata fetched server-to-server from Clerk. */
router.post("/profile", validate({ body: profileSchema }), async (_req, res) => {
  const clerkId = res.locals.clerkId as string;
  const input = getValidated<ProfileInput>(res, "body");

  try {
    const avatarUrl = await getVerifiedClerkAvatar(clerkId);
    const user = await getPrismaClient().user.upsert({
      where: { clerkId },
      update: { avatarUrl },
      create: { clerkId, username: input.username, displayName: input.displayName, avatarUrl },
      select: { id: true, username: true, displayName: true, avatarUrl: true, bio: true, createdAt: true },
    });
    res.status(201).json({ success: true, data: { profile: user } });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      throw new AppError(409, "USERNAME_TAKEN", "That username is already taken.");
    }
    throw error;
  }
});

/** Sync the authenticated Clerk user's own image; clients cannot submit an arbitrary URL. */
router.post("/profile/avatar/sync", async (_req, res) => {
  const clerkId = res.locals.clerkId as string;
  const avatarUrl = await getVerifiedClerkAvatar(clerkId);
  const user = await getPrismaClient().user.update({
    where: { clerkId },
    data: { avatarUrl },
    select: { id: true, username: true, displayName: true, avatarUrl: true, bio: true, createdAt: true },
  });
  res.status(200).json({ success: true, data: { profile: user } });
});

export default router;
