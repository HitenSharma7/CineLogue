import type { RequestHandler } from "express";
import { getValidated } from "../../middleware/validate";
import { AppError } from "../../utils/AppError";
import { usersService } from "./users.service";
import type { PaginationQuery, SearchQuery, UpdateProfileInput, UsernameParams } from "./users.validation";

function currentUserId(res: Parameters<RequestHandler>[1]) {
  const id = res.locals.authenticatedUserId;
  if (typeof id !== "string" || !id) throw new AppError(401, "UNAUTHORIZED", "Authentication is required.");
  return id;
}
export const getMe: RequestHandler = async (_req, res) => {
  res.json({ success: true, data: { profile: await usersService.getMe(currentUserId(res)) } });
};
export const updateMe: RequestHandler = async (_req, res) => {
  const body = getValidated<UpdateProfileInput>(res, "body");
  res.json({ success: true, data: { profile: await usersService.updateMe(currentUserId(res), body) } });
};
export const checkUsername: RequestHandler = async (_req, res) => {
  const params = getValidated<UsernameParams>(res, "params");
  res.json({ success: true, data: await usersService.usernameAvailability(params.username, currentUserId(res)) });
};
export const searchUsers: RequestHandler = async (_req, res) => {
  const query = getValidated<SearchQuery>(res, "query");
  res.json({ success: true, data: await usersService.search(query.q, query.page, query.limit) });
};
export const getPublicProfile: RequestHandler = async (_req, res) => {
  const params = getValidated<UsernameParams>(res, "params");
  res.json({ success: true, data: { profile: await usersService.publicProfile(params.username) } });
};
export const getUserStats: RequestHandler = async (_req, res) => {
  const params = getValidated<UsernameParams>(res, "params");
  res.json({ success: true, data: { stats: await usersService.stats(params.username) } });
};
export const getUserReviews: RequestHandler = async (_req, res) => {
  const params = getValidated<UsernameParams>(res, "params");
  const query = getValidated<PaginationQuery>(res, "query");
  res.json({ success: true, data: await usersService.activity("reviews", params.username, query.page, query.limit) });
};
export const getUserRatings: RequestHandler = async (_req, res) => {
  const params = getValidated<UsernameParams>(res, "params");
  const query = getValidated<PaginationQuery>(res, "query");
  res.json({ success: true, data: await usersService.activity("ratings", params.username, query.page, query.limit) });
};
export const getUserWatchlist: RequestHandler = async (_req, res) => {
  const params = getValidated<UsernameParams>(res, "params");
  const query = getValidated<PaginationQuery>(res, "query");
  res.json({ success: true, data: await usersService.activity("watchlist", params.username, query.page, query.limit) });
};
