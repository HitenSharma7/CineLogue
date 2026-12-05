import { AppError } from "../../utils/AppError";
import { notificationsRepository } from "../notifications/notifications.repository";

async function notify(input: Parameters<typeof notificationsRepository.create>[0]) {
  try { await notificationsRepository.create(input); } catch { /* Notification delivery must not break the social action. */ }
}
import { socialRepository } from "./social.repository";
import { mapRelationship } from "./social.mapper";
import type { RelationshipRecord } from "./social.types";

function pagination(page: number, limit: number, total: number) {
  return { page, limit, total, pages: Math.ceil(total / limit) };
}

function prismaCode(error: unknown): string | undefined {
  return typeof error === "object" && error !== null && "code" in error && typeof error.code === "string"
    ? error.code
    : undefined;
}

function otherUser(record: {
  userAId: string;
  userBId: string;
  userA: { id: string; username: string; displayName: string; avatarUrl: string | null };
  userB: { id: string; username: string; displayName: string; avatarUrl: string | null };
}, userId: string) {
  return record.userAId === userId ? record.userB : record.userA;
}

function requestCounterparty(record: {
  requestedById: string;
  userA: { id: string; username: string; displayName: string; avatarUrl: string | null };
  userB: { id: string; username: string; displayName: string; avatarUrl: string | null };
}) {
  return record.requestedById === record.userA.id ? record.userB : record.userA;
}

export const socialService = {
  async sendRequest(fromId: string, toId: string) {
    if (fromId === toId) {
      throw new AppError(400, "SELF_FRIEND_REQUEST", "You cannot send a friend request to yourself.");
    }

    if (!(await socialRepository.findUser(toId))) {
      throw new AppError(404, "USER_NOT_FOUND", "That CineLogue member was not found.");
    }

    const existing = await socialRepository.findPair(fromId, toId);

    if (existing?.status === "ACCEPTED") {
      throw new AppError(409, "ALREADY_FRIENDS", "You are already friends.");
    }

    if (existing?.status === "PENDING") {
      if (existing.requestedById === fromId) {
        throw new AppError(409, "REQUEST_ALREADY_SENT", "A friend request is already pending.");
      }

      const accepted = await socialRepository.transitionPending(existing.id, fromId, "ACCEPTED");
      if (!accepted) {
        throw new AppError(409, "REQUEST_STATE_CHANGED", "This friend request changed. Refresh and try again.");
      }
      await notify({ recipientId: existing.requestedById, actorId: fromId, type: "FRIEND_REQUEST_ACCEPTED", entityId: accepted.id, dedupeKey: "friend-request-accepted:" + accepted.id });
      return { status: "FRIENDS" as const, requestId: accepted.id };
    }

    if (existing?.status === "REJECTED") {
      const reopened = await socialRepository.reopenRejected(existing.id, fromId);
      if (!reopened) {
        throw new AppError(409, "REQUEST_STATE_CHANGED", "This relationship changed. Refresh and try again.");
      }
      await notify({ recipientId: toId, actorId: fromId, type: "FRIEND_REQUEST", entityId: reopened.id, dedupeKey: "friend-request:" + reopened.id + ":" + reopened.updatedAt.toISOString() });
      return { status: "OUTGOING_PENDING" as const, requestId: reopened.id };
    }

    try {
      const created = await socialRepository.createRequest(fromId, toId);
      await notify({ recipientId: toId, actorId: fromId, type: "FRIEND_REQUEST", entityId: created.id, dedupeKey: `friend-request:${created.id}` });
      return { status: "OUTGOING_PENDING" as const, requestId: created.id };
    } catch (error) {
      if (prismaCode(error) === "P2002") {
        // A simultaneous reverse request may have won the unique pair race.
        const raced = await socialRepository.findPair(fromId, toId);
        if (raced?.status === "PENDING" && raced.requestedById !== fromId) {
          const accepted = await socialRepository.transitionPending(raced.id, fromId, "ACCEPTED");
          if (accepted) return { status: "FRIENDS" as const, requestId: accepted.id };
        }
        throw new AppError(409, "REQUEST_ALREADY_EXISTS", "A friend request already exists.");
      }
      throw error;
    }
  },

  async respond(userId: string, requestId: string, decision: "ACCEPTED" | "REJECTED") {
    const updated = await socialRepository.transitionPending(requestId, userId, decision);
    if (!updated) {
      throw new AppError(404, "REQUEST_NOT_FOUND", "Incoming friend request not found.");
    }
    if (decision === "ACCEPTED") {
      const requesterId = updated.requestedById;
      await notify({ recipientId: requesterId, actorId: userId, type: "FRIEND_REQUEST_ACCEPTED", entityId: updated.id, dedupeKey: `friend-request-accepted:${updated.id}` });
    }
    return { status: updated.status, requestId: updated.id };
  },

  async cancelRequest(userId: string, requestId: string) {
    const result = await socialRepository.cancelRequest(requestId, userId);
    if (result.count !== 1) {
      throw new AppError(404, "REQUEST_NOT_FOUND", "Outgoing friend request not found.");
    }
  },

  async removeFriend(userId: string, otherId: string) {
    if (userId === otherId) {
      throw new AppError(400, "INVALID_FRIENDSHIP", "You cannot remove yourself as a friend.");
    }
    const result = await socialRepository.removeFriendship(userId, otherId);
    if (result.count !== 1) {
      throw new AppError(404, "FRIENDSHIP_NOT_FOUND", "Friendship not found.");
    }
  },

  async listFriends(userId: string, page: number, limit: number) {
    const result = await socialRepository.friends(userId, page, limit);
    return {
      friends: result.items.map((item) => ({
        friendshipId: item.id,
        user: otherUser(item, userId),
        since: item.updatedAt.toISOString(),
      })),
      pagination: pagination(page, limit, result.total),
    };
  },

  async listRequests(userId: string, direction: "incoming" | "outgoing", page: number, limit: number) {
    const result = await socialRepository.requests(userId, direction, page, limit);
    return {
      requests: result.items.map((item) => ({
        requestId: item.id,
        user: requestCounterparty(item),
        createdAt: item.createdAt.toISOString(),
      })),
      pagination: pagination(page, limit, result.total),
    };
  },

  async relationship(userId: string, otherId: string) {
    if (userId === otherId) {
      throw new AppError(400, "SELF_RELATIONSHIP", "You cannot query your relationship with yourself.");
    }
    if (!(await socialRepository.findUser(otherId))) {
      throw new AppError(404, "USER_NOT_FOUND", "User not found.");
    }
    return mapRelationship(await socialRepository.relationship(userId, otherId), userId);
  },

  async search(userId: string, q: string, page: number, limit: number) {
    const result = await socialRepository.searchUsers(userId, q, page, limit);
    const relationshipByUserId = new Map<string, RelationshipRecord>(
      result.relationships.map((item) => [item.userAId === userId ? item.userBId : item.userAId, {
        id: item.id,
        status: item.status,
        requestedById: item.requestedById,
      }]),
    );

    return {
      users: result.items.map((user) => ({
        ...user,
        relationship: mapRelationship(relationshipByUserId.get(user.id) ?? null, userId),
      })),
      pagination: pagination(page, limit, result.total),
    };
  },
};
