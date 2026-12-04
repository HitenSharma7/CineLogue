
import { z } from "zod";

export const registerUserBodySchema = z
  .object({
    username: z
      .string()
      .trim()
      .toLowerCase()
      .min(3, "Username must contain at least 3 characters.")
      .max(24, "Username cannot exceed 24 characters.")
      .regex(
        /^[a-z0-9_]+$/,
        "Username can contain only lowercase letters, numbers, and underscores.",
      ),

    displayName: z
      .string()
      .trim()
      .min(1, "Display name is required.")
      .max(50, "Display name cannot exceed 50 characters."),
  })
  .strict();

export type RegisterUserBody = z.infer<
  typeof registerUserBodySchema
>;
