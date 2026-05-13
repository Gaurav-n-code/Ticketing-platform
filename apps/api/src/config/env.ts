import "dotenv/config";
import { z } from "zod";

/**
 * Runtime configuration for the API.
 * Validating eagerly keeps startup failures obvious and production deploys predictable.
 */
const DEVELOPMENT_EVENTS_WRITE_API_KEY = "local-events-api-key";
const DEVELOPMENT_SEED_API_KEY = "local-seed-api-key";

const apiEnvSchema = z
  .object({
    API_HOST: z.string().min(1, "API_HOST is required").default("0.0.0.0"),
    API_PORT: z.coerce.number().int().positive().default(4000),
    DATABASE_URL: z
      .string()
      .url("DATABASE_URL must be a valid connection string")
      .optional(),
    EVENTS_WRITE_API_KEY: z.string().trim().min(16).optional(),
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    PRICING_DEMAND_WEIGHT: z.coerce.number().min(0).max(10).default(1),
    PRICING_INVENTORY_WEIGHT: z.coerce.number().min(0).max(10).default(1),
    PRICING_TIME_WEIGHT: z.coerce.number().min(0).max(10).default(1),
    SEED_API_KEY: z.string().trim().min(16).optional(),
    WEB_APP_ORIGIN: z.string().url().default("http://localhost:3000"),
  })
  .superRefine((value, context) => {
    if (value.NODE_ENV !== "production") {
      return;
    }

    if (!value.EVENTS_WRITE_API_KEY) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "EVENTS_WRITE_API_KEY is required in production deployments.",
        path: ["EVENTS_WRITE_API_KEY"],
      });
    }

    if (!value.SEED_API_KEY) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "SEED_API_KEY is required in production deployments.",
        path: ["SEED_API_KEY"],
      });
    }
  })
  .transform((value) => ({
    ...value,
    EVENTS_WRITE_API_KEY:
      value.EVENTS_WRITE_API_KEY ?? DEVELOPMENT_EVENTS_WRITE_API_KEY,
    SEED_API_KEY: value.SEED_API_KEY ?? DEVELOPMENT_SEED_API_KEY,
  }));

export type ApiEnv = Readonly<z.output<typeof apiEnvSchema>>;

export const env: ApiEnv = apiEnvSchema.parse(process.env);
