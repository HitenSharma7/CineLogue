
import { z } from "zod";

/* =========================================================
   Username validation
========================================================= */

const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Username must contain at least 3 characters.")
  .max(24, "Username cannot exceed 24 characters.")
  .regex(
    /^[a-z0-9_]+$/,
    "Username can contain only lowercase letters, numbers, and underscores.",
  );

/* =========================================================
   Public Taste DNA profile parameters
========================================================= */

export const tasteDnaUsernameParamsSchema = z.object({
  username: usernameSchema,
});

/* =========================================================
   Update Taste DNA privacy
========================================================= */

export const updateTasteDnaPrivacyBodySchema = z
  .object({
    tasteDnaPublic: z.boolean({
      error: "tasteDnaPublic must be a boolean.",
    }),
  })
  .strict();

/* =========================================================
   Export inferred TypeScript types
========================================================= */

export type TasteDnaUsernameParams = z.infer<
  typeof tasteDnaUsernameParamsSchema
>;

export type UpdateTasteDnaPrivacyBody = z.infer<
  typeof updateTasteDnaPrivacyBodySchema
>;
