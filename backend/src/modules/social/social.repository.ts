import { getPrismaClient } from "../../lib/prisma";
function pair(a: string, b: string) { return a < b ? { userAId: a, userBId: b } : { userAId: b, userBId: a }; }
const userSelect = { id: true, username: true, displayName: true, avatarUrl: true } as const;
export const socialRepository = {
  findUser(id: string) { return getPrismaClient().user.findUnique({ where: { id }, select: userSelect }); },
  findPair(a: string, b: string) { return getPrismaClient().friendship.findUnique({ where: { userAId_userBId: pair(a, b) } }); },
  createRequest(fromId: string, toId: string) {
    return getPrismaClient().friendship.create({ data: { ...pair(fromId, toId), requestedById: fromId, status: "PENDING" } });
  },
  updateStatus(id: string, status: "PENDING" | "ACCEPTED" | "REJECTED") {
    return getPrismaClient().friendship.update({ where: { id }, data: { status } });
  },
  deleteById(id: string) { return getPrismaClient().friendship.delete({ where: { id } }); },
  async friends(userId: string, page: number, limit: number) {
    const db = getPrismaClient();
    const where = { status: "ACCEPTED" as const, OR: [{ userAId: userId }, { userBId: userId }] };
    const [rows, total] = await Promise.all([
      db.friendship.findMany({ where, orderBy: { updatedAt: "desc" }, skip: (page - 1) * limit, take: limit,
        include: { userA: { select: userSelect }, userB: { select: userSelect } } }),
      db.friendship.count({ where }),
    ]);
    return { items: rows.map(row => ({ friendshipId: row.id, user: row.userAId === userId ? row.userB : row.userA, since: row.updatedAt })), total };
  },
  async requests(userId: string, direction: "incoming" | "outgoing", page: number, limit: number) {
    const db = getPrismaClient();
    const where = direction === "incoming"
      ? { status: "PENDING" as const, NOT: { requestedById: userId }, OR: [{ userAId: userId }, { userBId: userId }] }
      : { status: "PENDING" as const, requestedById: userId };
    const [rows, total] = await Promise.all([
      db.friendship.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * limit, take: limit,
        include: { userA: { select: userSelect }, userB: { select: userSelect } } }),
      db.friendship.count({ where }),
    ]);
    return { items: rows.map(row => ({ requestId: row.id, user: row.requestedById === userId ? row.userB : row.userA, createdAt: row.createdAt })), total };
  },
  async relationship(userId: string, otherId: string) {
    const friendship = await this.findPair(userId, otherId);
    if (!friendship) return { status: "NONE" as const, requestId: null };
    if (friendship.status === "ACCEPTED") return { status: "FRIENDS" as const, requestId: friendship.id };
    if (friendship.status === "PENDING") return { status: friendship.requestedById === userId ? "OUTGOING_PENDING" as const : "INCOMING_PENDING" as const, requestId: friendship.id };
    return { status: "REJECTED" as const, requestId: friendship.id };
  },
};
