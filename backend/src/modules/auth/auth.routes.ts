import { Router } from "express";
import { z } from "zod";
import { getPrismaClient } from "../../lib/prisma";
import { clerkSession, requireClerkIdentity } from "../../middleware/clerkAuth";
import { validate, getValidated } from "../../middleware/validate";
import { AppError } from "../../utils/AppError";

const router = Router();
const profileSchema = z.object({
  username: z.string().trim().min(3).max(24).regex(/^[a-zA-Z0-9_]+$/, "Use letters, numbers, and underscores only."),
  displayName: z.string().trim().min(2).max(40),
  avatarUrl: z.string().url().max(2048).optional().nullable(),
}).strict();

type ProfileInput = z.infer<typeof profileSchema>;

router.use(clerkSession, requireClerkIdentity);

router.get("/me", async (_req, res) => {
  const clerkId = res.locals.clerkId as string;
  const user = await getPrismaClient().user.findUnique({
    where: { clerkId },
    select: { id: true, clerkId: true, username: true, displayName: true, avatarUrl: true, bio: true, createdAt: true },
  });

  res.status(200).json({ success: true, data: { profile: user } });
});

router.post("/profile", validate({ body: profileSchema }), async (_req, res) => {
  const clerkId = res.locals.clerkId as string;
  const input = getValidated<ProfileInput>(res, "body");
  const prisma = getPrismaClient();

  const existing = await prisma.user.findUnique({ where: { clerkId } });
  if (existing) {
    res.status(200).json({
      success: true,
      data: { profile: {
        id: existing.id, clerkId: existing.clerkId, username: existing.username,
        displayName: existing.displayName, avatarUrl: existing.avatarUrl, bio: existing.bio,
        createdAt: existing.createdAt,
      } },
    });
    return;
  }

  try {
    const user = await prisma.user.create({
      data: {
        clerkId,
        username: input.username,
        displayName: input.displayName,
        ...(input.avatarUrl ? { avatarUrl: input.avatarUrl } : {}),
      },
      select: { id: true, clerkId: true, username: true, displayName: true, avatarUrl: true, bio: true, createdAt: true },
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
