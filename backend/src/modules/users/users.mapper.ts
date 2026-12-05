import type { UserProfile } from "./users.types";

type UserRecord = {
  id: string; username: string; displayName: string; avatarUrl: string | null;
  bio: string | null; createdAt: Date; updatedAt: Date;
};

export function mapUserProfile(user: UserRecord): UserProfile {
  return {
    id: user.id, username: user.username, displayName: user.displayName,
    avatarUrl: user.avatarUrl, bio: user.bio,
    createdAt: user.createdAt.toISOString(), updatedAt: user.updatedAt.toISOString(),
  };
}
