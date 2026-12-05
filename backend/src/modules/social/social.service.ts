import { AppError } from "../../utils/AppError";
import { socialRepository } from "./social.repository";

function pagination(page: number, limit: number, total: number) {
  return { page, limit, total, pages: Math.ceil(total / limit) };
}
function prismaCode(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && typeof error.code === "string" ? error.code : undefined;
}
function otherUser(record: any, userId: string) {
  return record.userAId === userId ? record.userB : record.userA;
}
function requestUser(record: any, direction: "incoming" | "outgoing", userId: string) {
  return direction === "incoming"
    ? (record.requestedById === record.userA.id ? record.userA : record.userB)
    : (record.requestedById === record.userA.id ? record.userB : record.userA);
}
function relationshipView(record: any, userId: string) {
  if (!record) return { status: "NONE" as const, requestId: null, direction: null };
  const direction = record.status === "PENDING"
    ? (record.requestedById === userId ? "outgoing" : "incoming")
    : null;
  return { status: record.status, requestId: record.id, direction };
}

export const socialService = {
  async sendRequest(userId: string, targetId: string) {
    if (userId === targetId) throw new AppError(400, "SELF_FRIEND_REQUEST", "You cannot send a friend request to yourself.");
    if (!(await socialRepository.findUser(targetId))) throw new AppError(404, "USER_NOT_FOUND", "User not found.");
    const existing = await socialRepository.findRelationship(userId, targetId);
    if (existing?.status === "ACCEPTED") throw new AppError(409, "ALREADY_FRIENDS", "You are already friends.");
    if (existing?.status === "PENDING") {
      if (existing.requestedById === userId) throw new AppError(409, "REQUEST_ALREADY_SENT", "A friend request is already pending.");
      const accepted = await socialRepository.updateRelationship(existing.id, "ACCEPTED");
      return { relationship: relationshipView(accepted, userId), message: "Friend request accepted. You are now friends." };
    }
    try {
      const request = existing
        ? await socialRepository.updateRelationship(existing.id, "PENDING")
        : await socialRepository.createRequest(userId, targetId);
      if (existing) {
        // A rejected relationship may be requested again; update requester explicitly below.
        const dbRecord = await socialRepository.findRelationship(userId, targetId);
        if (dbRecord?.requestedById !== userId) {
          throw new AppError(409, "REQUEST_CONFLICT", "Could not create this friend request. Please try again.");
        }
      }
      return { relationship: relationshipView(request, userId), message: "Friend request sent." };
    } catch (error) {
      if (prismaCode(error) === "P2002") throw new AppError(409, "REQUEST_ALREADY_SENT", "A friend request already exists.");
      throw error;
    }
  },
  async respond(userId: string, requestId: string, action: "ACCEPTED" | "REJECTED") {
    const request = await socialRepository.findRequestForParticipant(requestId, userId);
    if (!request || request.status !== "PENDING") throw new AppError(404, "REQUEST_NOT_FOUND", "Pending friend request not found.");
    if (request.requestedById === userId) throw new AppError(403, "NOT_REQUEST_RECIPIENT", "Only the recipient can respond to this request.");
    const updated = await socialRepository.updateRelationship(requestId, action);
    return { relationship: relationshipView(updated, userId), message: action === "ACCEPTED" ? "Friend request accepted." : "Friend request rejected." };
  },
  async cancelRequest(userId: string, requestId: string) {
    const request = await socialRepository.findRequestForParticipant(requestId, userId);
    if (!request || request.status !== "PENDING" || request.requestedById !== userId) {
      throw new AppError(404, "REQUEST_NOT_FOUND", "Outgoing friend request not found.");
    }
    await socialRepository.deleteRelationship(requestId);
    return { message: "Friend request cancelled." };
  },
  async removeFriend(userId: string, targetId: string) {
    const relationship = await socialRepository.findRelationship(userId, targetId);
    if (!relationship || relationship.status !== "ACCEPTED") throw new AppError(404, "FRIENDSHIP_NOT_FOUND", "Friendship not found.");
    await socialRepository.deleteRelationship(relationship.id);
    return { message: "Friend removed." };
  },
  async relationship(userId: string, targetId: string) {
    if (userId === targetId) return { status: "SELF", requestId: null, direction: null };
    if (!(await socialRepository.findUser(targetId))) throw new AppError(404, "USER_NOT_FOUND", "User not found.");
    return relationshipView(await socialRepository.findRelationship(userId, targetId), userId);
  },
  async list(userId: string, kind: "friends" | "incoming" | "outgoing", page: number, limit: number) {
    if (kind === "friends") {
      const result = await socialRepository.findFriends(userId, page, limit);
      return { users: result.items.map((item: any) => ({ ...otherUser(item, userId), friendshipId: item.id, friendsSince: item.updatedAt.toISOString() })), pagination: pagination(page, limit, result.total) };
    }
    const direction = kind;
    const result = await socialRepository.findPending(userId, direction, page, limit);
    return { requests: result.items.map((item: any) => ({
      id: item.id, createdAt: item.createdAt.toISOString(),
      user: requestUser(item, direction, userId),
    })), pagination: pagination(page, limit, result.total) };
  },
  async search(userId: string, q: string, page: number, limit: number) {
    const result = await socialRepository.searchUsers(userId, q, page, limit);
    const users = await Promise.all(result.items.map(async user => ({
      ...user,
      relationship: relationshipView(await socialRepository.findRelationship(userId, user.id), userId),
    })));
    return { users, pagination: pagination(page, limit, result.total) };
  },
};
