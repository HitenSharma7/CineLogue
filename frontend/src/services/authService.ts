import { ENV } from "@/config/env";

export interface CineLogueUser {
  id: string;
  clerkId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  bio: string | null;
}

export async function registerCineLogueUser(
  token: string,
  username: string,
  displayName: string,
): Promise<CineLogueUser> {
  const response = await fetch(`${ENV.apiBaseUrl}/api/v1/users`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      username,
      displayName,
    }),
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      result?.error?.message ?? "Unable to create your CineLogue profile.",
    );
  }

  return result.data.user as CineLogueUser;
}