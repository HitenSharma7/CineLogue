import { Router } from "express";
import { z } from "zod";
import { getCachedTraktImage } from "./trakt-image-cache";

const router = Router();
const imageUrlSchema = z.string().url().max(2048);

router.get("/trakt", async (req, res, next) => {
  const parsed = imageUrlSchema.safeParse(req.query.url);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      error: { code: "INVALID_IMAGE_URL", message: "A valid Trakt image URL is required." },
    });
    return;
  }

  try {
    const image = await getCachedTraktImage(parsed.data);
    res.setHeader("Content-Type", image.contentType);
    res.setHeader("Content-Length", String(image.body.byteLength));
    res.setHeader("Cache-Control", "public, max-age=604800, stale-while-revalidate=86400");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.status(200).end(image.body);
  } catch (error) {
    next(error);
  }
});

export default router;
