import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  CLERK_PUBLISHABLE_KEY: z.string().trim().min(1).optional(),
  CLERK_SECRET_KEY: z.string().trim().min(1).optional(),
  REELDB_API_KEY: z.string().trim().min(1).optional(),

  REELDB_BASE_URL: z
    .string()
    .url()
    .startsWith("https://")
    .default("https://api.reeldb.io"),

  REELDB_TIMEOUT_MS: z.coerce
    .number()
    .int()
    .min(1000)
    .max(30000)
    .default(8000),

  TRAKT_CLIENT_ID: z.string().trim().min(1).optional(),

  TRAKT_BASE_URL: z
    .string()
    .url()
    .startsWith("https://")
    .default("https://api.trakt.tv"),

  TRAKT_TIMEOUT_MS: z.coerce
    .number()
    .int()
    .min(1000)
    .max(30000)
    .default(8000),

  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),

  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
});

const parsed = envSchema.superRefine((value, context) => {
  const hasPublishableKey = Boolean(value.CLERK_PUBLISHABLE_KEY);
  const hasSecretKey = Boolean(value.CLERK_SECRET_KEY);

  if (hasPublishableKey !== hasSecretKey) {
    context.addIssue({
      code: "custom",
      path: [hasPublishableKey ? "CLERK_SECRET_KEY" : "CLERK_PUBLISHABLE_KEY"],
      message: "Both Clerk publishable and secret keys must be configured together.",
    });
  }

  if (value.NODE_ENV === "production" && !hasPublishableKey) {
    context.addIssue({
      code: "custom",
      path: ["CLERK_SECRET_KEY"],
      message: "Clerk keys are required in production.",
    });
  }
}).safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment configuration:");

  for (const issue of parsed.error.issues) {
    console.error(`- ${issue.path.join(".")}: ${issue.message}`);
  }

  process.exit(1);
}

export const env = parsed.data;
