import type { RequestHandler } from "express";
import { getValidated } from "../../middleware/validate";
import { AppError } from "../../utils/AppError";
import { getUserWatchHistory, markTitleWatched, removeTitleFromWatchHistory } from "./watchHistory.service";
import type { MarkWatchedBody, WatchHistoryItemParams, WatchHistoryQuery } from "./watchHistory.validation";

function authenticatedUserId(res: Parameters<RequestHandler>[1]) {
  const userId = res.locals.authenticatedUserId;
  if (typeof userId !== "string" || !userId) {
    throw new AppError(401, "UNAUTHORIZED", "Authentication is required.");
  }
  return userId;
}

export const getWatchHistory: RequestHandler = async (_req, res) => {
  const result = await getUserWatchHistory(
    authenticatedUserId(res),
    getValidated<WatchHistoryQuery>(res, "query"),
  );
  res.status(200).json({ success: true, data: result });
};

export const markWatched: RequestHandler = async (_req, res) => {
  const item = await markTitleWatched(
    authenticatedUserId(res),
    getValidated<MarkWatchedBody>(res, "body"),
  );
  res.status(200).json({ success: true, data: item });
};

export const removeFromWatchHistory: RequestHandler = async (_req, res) => {
  const params = getValidated<WatchHistoryItemParams>(res, "params");
  await removeTitleFromWatchHistory(authenticatedUserId(res), params.mediaItemId);
  res.status(200).json({ success: true, data: { message: "Title removed from watch history." } });
};
