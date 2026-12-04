import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "../src/utils/AppError";

const { findUnique, create } = vi.hoisted(() => ({
  findUnique: vi.fn(),
  create: vi.fn(),
}));

vi.mock("../src/config/prisma", () => ({
  prisma: {
    user: {
      findUnique,
      create,
    },
  },
}));

import { registerUser } from "../src/modules/users/users.service";

const input = {
  username: "test_user",
  displayName: "Test User",
};

const mockUser = {
  id: "user-uuid",
  clerkId: "clerk_user_123",
  username: "test_user",
  displayName: "Test User",
  avatarUrl: null,
  bio: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe("Users service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("creates a new user", async () => {
    findUnique.mockResolvedValue(null);
    create.mockResolvedValue(mockUser);

    const result = await registerUser("clerk_user_123", input);

    expect(result).toEqual(mockUser);
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          clerkId: "clerk_user_123",
          username: "test_user",
          displayName: "Test User",
        },
      }),
    );
  });

  it("returns an existing user without creating a duplicate", async () => {
    findUnique.mockResolvedValue(mockUser);

    const result = await registerUser("clerk_user_123", input);

    expect(result).toEqual(mockUser);
    expect(create).not.toHaveBeenCalled();
  });

  it("returns the existing user after a concurrent registration", async () => {
    findUnique
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(mockUser);

    create.mockRejectedValue({ code: "P2002" });

    const result = await registerUser("clerk_user_123", input);

    expect(result).toEqual(mockUser);
  });

  it("returns 409 when the username belongs to another user", async () => {
    findUnique.mockResolvedValue(null);
    create.mockRejectedValue({ code: "P2002" });

    await expect(
      registerUser("clerk_user_456", input),
    ).rejects.toMatchObject({
      statusCode: 409,
      code: "USERNAME_TAKEN",
    });
  });

  it("rethrows unexpected database errors", async () => {
    findUnique.mockResolvedValue(null);
    create.mockRejectedValue(new Error("Database unavailable"));

    await expect(
      registerUser("clerk_user_123", input),
    ).rejects.toThrow("Database unavailable");
  });
});