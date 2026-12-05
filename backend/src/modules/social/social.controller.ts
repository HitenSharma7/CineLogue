import type { RequestHandler } from "express";
import { getValidated } from "../../middleware/validate";
import { AppError } from "../../utils/AppError";
import type { PaginationQuery, RequestIdParams, SearchQuery, UserIdParams } from "./social.validation";
import { socialService } from "./social.service";

function currentUserId(res: Parameters<RequestHandler>[1]) {
  const id = res.locals.authenticatedUserId;
  if (typeof id !== "string" || !id) {
    throw new AppError(401, "UNAUTHORIZED", "Authentication is required.");
  }
  return id;
}

export const sendRequest: RequestHandler = async (_req, res) => {
  const { userId } = getValidated<UserIdParams>(res, "params");
  res.status(201).json({ success: true, data: await socialService.sendRequest(currentUserId(res), userId) });
};

export const acceptRequest: RequestHandler = async (_req, res) => {
  const { requestId } = getValidated<RequestIdParams>(res, "params");
  res.json({ success: true, data: await socialService.respond(currentUserId(res), requestId, "ACCEPTED") });
};

export const rejectRequest: RequestHandler = async (_req, res) => {
  const { requestId } = getValidated<RequestIdParams>(res, "params");
  res.json({ success: true, data: await socialService.respond(currentUserId(res), requestId, "REJECTED") });
};

export const cancelRequest: RequestHandler = async (_req, res) => {
  const { requestId } = getValidated<RequestIdParams>(res, "params");
  await socialService.cancelRequest(currentUserId(res), requestId);
  res.status(204).send();
};

export const removeFriend: RequestHandler = async (_req, res) => {
  const { userId } = getValidated<UserIdParams>(res, "params");
  await socialService.removeFriend(currentUserId(res), userId);
  res.status(204).send();
};

export const getFriends: RequestHandler = async (_req, res) => {
  const query = getValidated<PaginationQuery>(res, "query");
  res.json({ success: true, data: await socialService.listFriends(currentUserId(res), query.page, query.limit) });
};

export const getIncomingRequests: RequestHandler = async (_req, res) => {
  const query = getValidated<PaginationQuery>(res, "query");
  res.json({ success: true, data: await socialService.listRequests(currentUserId(res), "incoming", query.page, query.limit) });
};

export const getOutgoingRequests: RequestHandler = async (_req, res) => {
  const query = getValidated<PaginationQuery>(res, "query");
  res.json({ success: true, data: await socialService.listRequests(currentUserId(res), "outgoing", query.page, query.limit) });
};

export const getRelationship: RequestHandler = async (_req, res) => {
  const { userId } = getValidated<UserIdParams>(res, "params");
  res.json({ success: true, data: await socialService.relationship(currentUserId(res), userId) });
};

export const searchUsers: RequestHandler = async (_req, res) => {
  const query = getValidated<SearchQuery>(res, "query");
  res.json({ success: true, data: await socialService.search(currentUserId(res), query.q, query.page, query.limit) });
};
