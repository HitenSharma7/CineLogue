import { Prisma } from "../../generated/prisma/client";
import { getPrismaClient } from "../../lib/prisma";

const userSelect = {
  id: true, username: true, displayName: true, avatarUrl: true, bio: true,
} satisfies Prisma.UserSelect;

function pair(a: string, b: string) {
  return a < b ? { userAId: a, userBId: b } : { userAId: b, userBId: a };
}

export const socialRepository = {
  findUser(id: string) {
    return getPrismaClient().user.findUnique({ where: { id }, select: { id: true } });
  },
  findRelationship(userId: string, otherUserId: string) {
    return getPrismaClient().friendship.findUnique({
      where: { userAId_userBId: pair(userId, otherUserId) },
      select: { id: true, status: true, requestedById: true, createdAt: true, updatedAt: true },
    });
  },
  createRequest(requesterId: string, recipientId: string) {
    return getPrismaClient().friendship.create({
      data: { ...pair(requesterId, recipientId), requestedById: requesterId, status: "PENDING" },
      select: { id: true, status: true, requestedById: true, createdAt: true, updatedAt: true },
    });
  },
  updateRelationship(id: string, status: "PENDING" | "ACCEPTED" | "REJECTED") {
    return getPrismaClient().friendship.update({
      where: { id }, data: { status },
      select: { id: true, status: true, requestedById: true, createdAt: true, updatedAt: true },
    });
  },
  deleteRelationship(id: string) {
    return getPrismaClient().friendship.deleteMany({ where: { id } });
  },
  async findRequestForParticipant(requestId: string, userId: string) {
    return getPrismaClient().friendship.findFirst({
      where: { id: requestId, OR: [{ userAId: userId }, { userBId: userId }] },
      select: { id: true, userAId: true, userBId: true, requestedById: true, status: true },
    });
  },
  async findPending(userId: string, direction: "incoming" | "outgoing", page: number, limit: number) {
    const where: Prisma.FriendshipWhereInput = {
      status: "PENDING",
      ...(direction === "incoming" ? { NOT: { requestedById: userId }, OR: [{ userAId: userId }, { userBId: userId }] } :
        { requestedById: userId }),
    };
    const db = getPrismaClient();
    const [items, total] = await Promise.all([
      db.friendship.findMany({
        where, orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * limit, take: limit,
        select: { id: true, status: true, requestedById: true, createdAt: true,
          userA: { select: userSelect }, userB: { select: userSelect } },
      }),
      db.friendship.count({ where }),
    ]);
    return { items, total };
  },
  async findFriends(userId: string, page: number, limit: number) {
    const where: Prisma.FriendshipWhereInput = {
      status: "ACCEPTED", OR: [{ userAId: userId }, { userBId: userId }],
    };
    const db = getPrismaClient();
    const [items, total] = await Promise.all([
      db.friendship.findMany({
        where, orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * limit, take: limit,
        select: { id: true, userAId: true, userBId: true, updatedAt: true,
          userA: { select: userSelect }, userB: { select: userSelect } },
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
      db.user.findMany({ where, select: userSelect, orderBy: { username: "asc" }, skip: (page - 1) * limit, take: limit }),
      db.user.count({ where }),
    ]);
    return { items, total };
  },
};
