import { Prisma } from "../../generated/prisma/client";
import { AppError } from "../../utils/AppError";
import { usersRepository } from "./users.repository";
import { mapUserProfile } from "./users.mapper";
import type { UpdateProfileInput } from "./users.validation";

function pagination(page: number, limit: number, total: number) {
  return { page, limit, total, pages: Math.ceil(total / limit) };
}
function prismaCode(error: unknown): string | undefined {
  return typeof error === "object" && error !== null && "code" in error && typeof error.code === "string" ? error.code : undefined;
}

export const usersService = {
  async getMe(userId: string) {
    const user = await usersRepository.findById(userId);
    if (!user) throw new AppError(404, "USER_NOT_FOUND", "User profile not found.");
    return mapUserProfile(user);
  },
  async updateMe(userId: string, input: UpdateProfileInput) {
    if (input.username && await usersRepository.usernameTaken(input.username, userId)) {
      throw new AppError(409, "USERNAME_TAKEN", "That username is already taken.");
    }
    try {
      return mapUserProfile(await usersRepository.update(userId, input as Prisma.UserUpdateInput));
    } catch (error) {
      if (prismaCode(error) === "P2002") throw new AppError(409, "USERNAME_TAKEN", "That username is already taken.");
      throw error;
    }
  },
  async usernameAvailability(username: string, currentUserId?: string) {
    return { username, available: !(await usersRepository.usernameTaken(username, currentUserId)) };
  },
  async publicProfile(username: string) {
    const user = await usersRepository.findByUsername(username);
    if (!user) throw new AppError(404, "USER_NOT_FOUND", "User not found.");
    return { ...mapUserProfile(user), stats: await usersRepository.stats(user.id) };
  },
  async search(q: string, page: number, limit: number) {
    const result = await usersRepository.search(q, page, limit);
    return { users: result.items.map(mapUserProfile), pagination: pagination(page, limit, result.total) };
  },
  async stats(username: string) {
    const user = await usersRepository.findByUsername(username);
    if (!user) throw new AppError(404, "USER_NOT_FOUND", "User not found.");
    return usersRepository.stats(user.id);
  },
  async activity(kind: "reviews" | "ratings" | "watchlist", username: string, page: number, limit: number) {
    const user = await usersRepository.findByUsername(username);
    if (!user) throw new AppError(404, "USER_NOT_FOUND", "User not found.");
    const result = await usersRepository[kind](user.id, page, limit);
    return { [kind]: result.items, pagination: pagination(page, limit, result.total) };
  },
};
