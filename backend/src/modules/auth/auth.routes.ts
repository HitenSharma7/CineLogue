import { Router } from "express";
import { z } from "zod";
import { getPrismaClient } from "../../lib/prisma";
import { requireClerkIdentity } from "../../middleware/clerkAuth";
import { validate, getValidated } from "../../middleware/validate";
import { AppError } from "../../utils/AppError";

const router = Router();

const clerkAvatarUrl = z.string().url().max(2048).nullable().optional().refine((value) => {
  if (value == null) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname === "img.clerk.com" && !url.username && !url.password;
  } catch {
    return false;
  }
}, "Avatar must be a secure Clerk-hosted image URL.");

const profileSchema = z.object({
  username: z.string().trim().min(3).max(24)
    .regex(/^[a-zA-Z0-9_]+$/, "Use letters, numbers, and underscores only.")
    .transform((value) => value.toLowerCase()),
  displayName: z.string().trim().min(2).max(40),
  avatarUrl: clerkAvatarUrl,
}).strict();

type ProfileInput = z.infer<typeof profileSchema>;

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

/** Create a local profile after Clerk has authenticated the user. */
router.post("/profile", validate({ body: profileSchema }), async (_req, res) => {
  const clerkId = res.locals.clerkId as string;
  const input = getValidated<ProfileInput>(res, "body");

  try {
    const user = await getPrismaClient().user.upsert({
      where: { clerkId },
      update: {
        ...(input.avatarUrl !== undefined ? { avatarUrl: input.avatarUrl } : {}),
      },
      create: {
        clerkId,
        username: input.username,
        displayName: input.displayName,
        ...(input.avatarUrl !== undefined ? { avatarUrl: input.avatarUrl } : {}),
      },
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

export default router;
