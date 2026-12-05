import type { RequestHandler } from "express";
import { getValidated } from "../../middleware/validate";
import { AppError } from "../../utils/AppError";
import { socialService } from "./social.service";
import type { PaginationQuery, RequestIdParams, SearchQuery, UserIdParams } from "./social.validation";

function currentUserId(res: Parameters<RequestHandler>[1]) {
  const id = res.locals.authenticatedUserId;
  if (typeof id !== "string" || !id) throw new AppError(401, "UNAUTHORIZED", "Authentication is required.");
  return id;
}
export const sendRequest: RequestHandler = async (_req, res) => {
  const p = getValidated<UserIdParams>(res, "params");
  res.status(201).json({ success: true, data: await socialService.sendRequest(currentUserId(res), p.userId) });
};
export const acceptRequest: RequestHandler = async (_req, res) => {
  const p = getValidated<RequestIdParams>(res, "params");
  res.json({ success: true, data: await socialService.respond(currentUserId(res), p.requestId, "ACCEPTED") });
};
export const rejectRequest: RequestHandler = async (_req, res) => {
  const p = getValidated<RequestIdParams>(res, "params");
  res.json({ success: true, data: await socialService.respond(currentUserId(res), p.requestId, "REJECTED") });
};
export const cancelRequest: RequestHandler = async (_req, res) => {
  const p = getValidated<RequestIdParams>(res, "params");
  res.json({ success: true, data: await socialService.cancelRequest(currentUserId(res), p.requestId) });
};
export const removeFriend: RequestHandler = async (_req, res) => {
  const p = getValidated<UserIdParams>(res, "params");
  res.json({ success: true, data: await socialService.removeFriend(currentUserId(res), p.userId) });
};
export const getFriends: RequestHandler = async (_req, res) => {
  const q = getValidated<PaginationQuery>(res, "query");
  res.json({ success: true, data: await socialService.list(currentUserId(res), "friends", q.page, q.limit) });
};
export const getIncoming: RequestHandler = async (_req, res) => {
  const q = getValidated<PaginationQuery>(res, "query");
  res.json({ success: true, data: await socialService.list(currentUserId(res), "incoming", q.page, q.limit) });
};
export const getOutgoing: RequestHandler = async (_req, res) => {
  const q = getValidated<PaginationQuery>(res, "query");
  res.json({ success: true, data: await socialService.list(currentUserId(res), "outgoing", q.page, q.limit) });
};
export const getRelationship: RequestHandler = async (_req, res) => {
  const p = getValidated<UserIdParams>(res, "params");
  res.json({ success: true, data: await socialService.relationship(currentUserId(res), p.userId) });
};
export const searchUsers: RequestHandler = async (_req, res) => {
  const q = getValidated<SearchQuery>(res, "query");
  res.json({ success: true, data: await socialService.search(currentUserId(res), q.q, q.page, q.limit) });
};
