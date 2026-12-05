export type UserProfile = {
  id: string; username: string; displayName: string; avatarUrl: string | null;
  bio: string | null; createdAt: string; updatedAt: string;
};
export type Pagination = { page: number; limit: number; total: number; pages: number };
