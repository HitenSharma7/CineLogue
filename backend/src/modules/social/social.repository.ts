import { Prisma } from "../../generated/prisma/client";
import { getPrismaClient } from "../../lib/prisma";

const personSelect = {
  id: true,
  username: true,
  displayName: true,
  avatarUrl: true,
} satisfies Prisma.UserSelect;

const relationshipSelect = {
  id: true,
  status: true,
  requestedById: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.FriendshipSelect;

function pair(a: string, b: string) {
  return a < b ? { userAId: a, userBId: b } : { userAId: b, userBId: a };
}

export const socialRepository = {
  findUser(id: string) {
    return getPrismaClient().user.findUnique({ where: { id }, select: personSelect });
  },

  findPair(a: string, b: string) {
    return getPrismaClient().friendship.findUnique({
      where: { userAId_userBId: pair(a, b) },
      select: relationshipSelect,
    });
  },

  createRequest(fromId: string, toId: string) {
    return getPrismaClient().friendship.create({
      data: {
        ...pair(fromId, toId),
        requestedById: fromId,
        status: "PENDING",
      },
      select: relationshipSelect,
    });
  },

  async transitionPending(requestId: string, actorId: string, status: "ACCEPTED" | "REJECTED") {
    const db = getPrismaClient();
    const result = await db.friendship.updateMany({
      where: {
        id: requestId,
        status: "PENDING",
        requestedById: { not: actorId },
        OR: [{ userAId: actorId }, { userBId: actorId }],
      },
      data: { status },
    });
    if (result.count !== 1) return null;
    return db.friendship.findUnique({ where: { id: requestId }, select: relationshipSelect });
  },

  async reopenRejected(requestId: string, requesterId: string) {
    const db = getPrismaClient();
    const result = await db.friendship.updateMany({
      where: { id: requestId, status: "REJECTED" },
      data: { status: "PENDING", requestedById: requesterId },
    });
    if (result.count !== 1) return null;
    return db.friendship.findUnique({ where: { id: requestId }, select: relationshipSelect });
  },

  async cancelRequest(requestId: string, requesterId: string) {
    return getPrismaClient().friendship.deleteMany({
      where: { id: requestId, status: "PENDING", requestedById: requesterId },
    });
  },

  async removeFriendship(userId: string, otherUserId: string) {
    return getPrismaClient().friendship.deleteMany({
      where: {
        ...pair(userId, otherUserId),
        status: "ACCEPTED",
      },
    });
  },

  async friends(userId: string, page: number, limit: number) {
    const where: Prisma.FriendshipWhereInput = {
      status: "ACCEPTED",
      OR: [{ userAId: userId }, { userBId: userId }],
    };
    const db = getPrismaClient();
    const [items, total] = await Promise.all([
      db.friendship.findMany({
        where,
        orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          userAId: true,
          userBId: true,
          updatedAt: true,
          userA: { select: personSelect },
          userB: { select: personSelect },
        },
      }),
      db.friendship.count({ where }),
    ]);
    return { items, total };
  },

  async requests(userId: string, direction: "incoming" | "outgoing", page: number, limit: number) {
    const where: Prisma.FriendshipWhereInput = direction === "incoming"
      ? {
          status: "PENDING",
          requestedById: { not: userId },
          OR: [{ userAId: userId }, { userBId: userId }],
        }
      : { status: "PENDING", requestedById: userId };

    const db = getPrismaClient();
    const [items, total] = await Promise.all([
      db.friendship.findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          userAId: true,
          userBId: true,
          requestedById: true,
          createdAt: true,
          userA: { select: personSelect },
          userB: { select: personSelect },
        },
      }),
      db.friendship.count({ where }),
    ]);
    return { items, total };
  },

  async searchUsers(userId: string, q: string, page: number, limit: number) {
    const where: Prisma.UserWhereInput = {
      id: { not: userId },
      OR: [
        { username: { contains: q, mode: "insensitive" } },
        { displayName: { contains: q, mode: "insensitive" } },
      ],
    };
    const db = getPrismaClient();
    const [items, total] = await Promise.all([
      db.user.findMany({
        where,
        select: personSelect,
        orderBy: [{ username: "asc" }, { id: "asc" }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.user.count({ where }),
    ]);

    const ids = items.map((item) => item.id);
    const relationships = ids.length === 0
      ? []
      : await db.friendship.findMany({
          where: {
            OR: [
              { userAId: userId, userBId: { in: ids } },
              { userBId: userId, userAId: { in: ids } },
            ],
          },
          select: { id: true, userAId: true, userBId: true, status: true, requestedById: true },
        });

    return { items, total, relationships };
  },

  relationship(userId: string, otherUserId: string) {
    return this.findPair(userId, otherUserId);
  },
};
