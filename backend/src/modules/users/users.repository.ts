import { Prisma } from "../../generated/prisma/client";
import { getPrismaClient } from "../../lib/prisma";

const profileSelect = {
  id: true, username: true, displayName: true, avatarUrl: true, bio: true,
  createdAt: true, updatedAt: true,
} satisfies Prisma.UserSelect;

export const usersRepository = {
  findById(id: string) {
    return getPrismaClient().user.findUnique({ where: { id }, select: profileSelect });
  },
  findByUsername(username: string) {
    return getPrismaClient().user.findUnique({ where: { username }, select: profileSelect });
  },
  update(id: string, data: Prisma.UserUpdateInput) {
    return getPrismaClient().user.update({ where: { id }, data, select: profileSelect });
  },
  async usernameTaken(username: string, exceptId?: string) {
    return Boolean(await getPrismaClient().user.findFirst({
      where: { username, ...(exceptId ? { NOT: { id: exceptId } } : {}) },
      select: { id: true },
    }));
  },
  async search(q: string, page: number, limit: number) {
    const where: Prisma.UserWhereInput = {
      OR: [{ username: { contains: q, mode: "insensitive" } }, { displayName: { contains: q, mode: "insensitive" } }],
    };
    const db = getPrismaClient();
    const [items, total] = await Promise.all([
      db.user.findMany({ where, select: profileSelect, orderBy: { username: "asc" }, skip: (page - 1) * limit, take: limit }),
      db.user.count({ where }),
    ]);
    return { items, total };
  },
  async stats(userId: string) {
    const db = getPrismaClient();
    const [reviews, ratings, watchlist, watched] = await Promise.all([
      db.review.count({ where: { userId } }),
      db.rating.count({ where: { userId } }),
      db.watchlist.count({ where: { userId, removedAt: null } }),
      db.watchHistory.count({ where: { userId } }),
    ]);
    return { reviews, ratings, watchlist, watched };
  },
  async reviews(userId: string, page: number, limit: number) {
    const db = getPrismaClient();
    const where = { userId };
    const [items, total] = await Promise.all([
      db.review.findMany({
        where, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip: (page - 1) * limit, take: limit,
        select: { id: true, content: true, createdAt: true, updatedAt: true,
          mediaItem: { select: { id: true, title: true, mediaType: true, year: true, posterUrl: true } },
          _count: { select: { likes: true } } },
      }),
      db.review.count({ where }),
    ]);
    return { items, total };
  },
  async ratings(userId: string, page: number, limit: number) {
    const db = getPrismaClient();
    const where = { userId };
    const [items, total] = await Promise.all([
      db.rating.findMany({
        where, orderBy: [{ updatedAt: "desc" }, { id: "desc" }], skip: (page - 1) * limit, take: limit,
        select: { id: true, value: true, createdAt: true, updatedAt: true,
          mediaItem: { select: { id: true, title: true, mediaType: true, year: true, posterUrl: true } } },
      }),
      db.rating.count({ where }),
    ]);
    return { items: items.map(item => ({ ...item, value: Number(item.value) })), total };
  },
  async watchlist(userId: string, page: number, limit: number) {
    const db = getPrismaClient();
    const where = { userId, removedAt: null };
    const [items, total] = await Promise.all([
      db.watchlist.findMany({
        where, orderBy: [{ addedAt: "desc" }, { id: "desc" }], skip: (page - 1) * limit, take: limit,
        select: { id: true, addedAt: true,
          mediaItem: { select: { id: true, title: true, mediaType: true, year: true, posterUrl: true } } },
      }),
      db.watchlist.count({ where }),
    ]);
    return { items, total };
  },
};
