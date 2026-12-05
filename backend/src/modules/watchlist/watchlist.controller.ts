import type { RequestHandler } from "express";
import { getValidated } from "../../middleware/validate";
import { AppError } from "../../utils/AppError";
import { addTitleToWatchlist, getUserWatchlist, removeTitleFromWatchlist } from "./watchlist.service";
import type { AddWatchlistBody, WatchlistItemParams, WatchlistQuery } from "./watchlist.validation";

function authenticatedUserId(res: Parameters<RequestHandler>[1]) {
  const userId = res.locals.authenticatedUserId;
  if (typeof userId !== "string" || !userId) {
    throw new AppError(401, "UNAUTHORIZED", "Authentication is required.");
  }
  return userId;
}

export const addToWatchlist: RequestHandler = async (_req, res) => {
  const userId = authenticatedUserId(res);
  const body = getValidated<AddWatchlistBody>(res, "body");
  const item = await addTitleToWatchlist(userId, body);
  res.status(201).json({ success: true, data: item });
};

export const getWatchlist: RequestHandler = async (_req, res) => {
  const userId = authenticatedUserId(res);
  const query = getValidated<WatchlistQuery>(res, "query");
  const result = await getUserWatchlist(userId, query);
  res.status(200).json({ success: true, data: result });
};

export const removeFromWatchlist: RequestHandler = async (_req, res) => {
  const userId = authenticatedUserId(res);
  const params = getValidated<WatchlistItemParams>(res, "params");
  await removeTitleFromWatchlist(userId, params.mediaItemId);
  res.status(200).json({ success: true, data: { message: "Title removed from watchlist." } });
};
