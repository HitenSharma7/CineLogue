import { Router } from "express";
import { z } from "zod";
import { vaultService } from "./vault.service";

const router = Router();
const slugSchema = z.string().trim().min(1).max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const titleIdSchema = z.coerce.number().int().positive().safe();
const typeSchema = z.enum(["movie", "series"]);

router.get("/collections", (_req, res) => {
  res.status(200).json({ success: true, data: vaultService.listCollections() });
});

router.get("/collections/:slug", async (req, res, next) => {
  const slug = slugSchema.safeParse(req.params.slug);
  const type = typeSchema.optional().safeParse(req.query.type);
  const offset = z.coerce.number().int().min(0).default(0).safeParse(req.query.offset);
  const limit = z.coerce.number().int().min(1).max(25).default(5).safeParse(req.query.limit);
  if (!slug.success || !type.success || !offset.success || !limit.success) {
    res.status(400).json({ success: false, error: { code: "VALIDATION_ERROR", message: "Invalid Vault collection query." } });
    return;
  }
  try {
    const data = await vaultService.getCollection(slug.data, { type: type.data, offset: offset.data, limit: limit.data });
    res.status(200).json({ success: true, data });
  } catch (error) { next(error); }
});

router.get("/collections/:slug/retry/:type/:title/:year", async (req, res, next) => {
  const slug = slugSchema.safeParse(req.params.slug);
  const type = typeSchema.safeParse(req.params.type);
  const title = z.string().trim().min(1).max(200).safeParse(req.params.title);
  const year = z.coerce.number().int().min(1800).max(2100).safeParse(req.params.year);
  if (!slug.success || !type.success || !title.success || !year.success) {
    res.status(400).json({ success: false, error: { code: "VALIDATION_ERROR", message: "Invalid Vault retry reference." } });
    return;
  }
  try {
    const data = await vaultService.retryTitle(slug.data, title.data, year.data, type.data);
    res.status(200).json({ success: true, data });
  } catch (error) { next(error); }
});

router.get("/collections/:slug/titles/:type/:traktId", async (req, res, next) => {
  const slug = slugSchema.safeParse(req.params.slug);
  const type = typeSchema.safeParse(req.params.type);
  const traktId = titleIdSchema.safeParse(req.params.traktId);
  if (!slug.success || !type.success || !traktId.success) {
    res.status(400).json({ success: false, error: { code: "VALIDATION_ERROR", message: "Invalid Vault title reference." } });
    return;
  }
  try {
    const data = await vaultService.getTitle(slug.data, traktId.data, type.data);
    res.status(200).json({ success: true, data });
  } catch (error) { next(error); }
});
export default router;
