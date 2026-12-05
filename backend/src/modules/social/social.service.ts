import { AppError } from "../../utils/AppError";
import { getPrismaClient } from "../../lib/prisma";
import { socialRepository } from "./social.repository";
function pagination(page: number, limit: number, total: number) { return { page, limit, total, pages: Math.ceil(total / limit) }; }
function hasCode(error: unknown, code: string) { return typeof error === "object" && error !== null && "code" in error && error.code === code; }
export const socialService = {
  async sendRequest(fromId: string, toId: string) {
    if (fromId === toId) throw new AppError(400, "SELF_FRIEND_REQUEST", "You cannot send a friend request to yourself.");
    if (!(await socialRepository.findUser(toId))) throw new AppError(404, "USER_NOT_FOUND", "That CineLogue member was not found.");
    const existing = await socialRepository.findPair(fromId, toId);
    if (existing?.status === "ACCEPTED") throw new AppError(409, "ALREADY_FRIENDS", "You are already friends.");
    if (existing?.status === "PENDING") {
      if (existing.requestedById === fromId) throw new AppError(409, "REQUEST_ALREADY_SENT", "A friend request is already pending.");
      await socialRepository.updateStatus(existing.id, "ACCEPTED");
      return { status: "FRIENDS" as const, requestId: existing.id };
    }
    if (existing?.status === "REJECTED") {
      await getPrismaClient().friendship.update({ where: { id: existing.id }, data: { status: "PENDING", requestedById: fromId } });
      return { status: "OUTGOING_PENDING" as const, requestId: existing.id };
    }
    try {
      const created = await socialRepository.createRequest(fromId, toId);
      return { status: "OUTGOING_PENDING" as const, requestId: created.id };
    } catch (error) {
      if (hasCode(error, "P2002")) throw new AppError(409, "REQUEST_ALREADY_EXISTS", "A relationship request already exists.");
      throw error;
    }
  },
  async respond(userId: string, requestId: string, decision: "ACCEPTED" | "REJECTED") {
    const request = await getPrismaClient().friendship.findUnique({ where: { id: requestId } });
    if (!request || request.status !== "PENDING" || request.requestedById === userId || (request.userAId !== userId && request.userBId !== userId))
      throw new AppError(404, "REQUEST_NOT_FOUND", "Incoming friend request not found.");
    const updated = await socialRepository.updateStatus(requestId, decision);
    return { status: updated.status, requestId: updated.id };
  },
  async cancelRequest(userId: string, requestId: string) {
    const request = await getPrismaClient().friendship.findUnique({ where: { id: requestId } });
    if (!request || request.status !== "PENDING" || request.requestedById !== userId)
      throw new AppError(404, "REQUEST_NOT_FOUND", "Outgoing friend request not found.");
    await socialRepository.deleteById(requestId);
  },
  async removeFriend(userId: string, otherId: string) {
    const friendship = await socialRepository.findPair(userId, otherId);
    if (!friendship || friendship.status !== "ACCEPTED") throw new AppError(404, "FRIENDSHIP_NOT_FOUND", "Friendship not found.");
    await socialRepository.deleteById(friendship.id);
  },
  async listFriends(userId: string, page: number, limit: number) {
    const result = await socialRepository.friends(userId, page, limit);
    return { friends: result.items, pagination: pagination(page, limit, result.total) };
  },
  async listRequests(userId: string, direction: "incoming" | "outgoing", page: number, limit: number) {
    const result = await socialRepository.requests(userId, direction, page, limit);
    return { requests: result.items, pagination: pagination(page, limit, result.total) };
  },
  async relationship(userId: string, otherId: string) {
    if (userId === otherId) throw new AppError(400, "SELF_RELATIONSHIP", "You cannot query your relationship with yourself.");
    if (!(await socialRepository.findUser(otherId))) throw new AppError(404, "USER_NOT_FOUND", "User not found.");
    return socialRepository.relationship(userId, otherId);
  },
};
