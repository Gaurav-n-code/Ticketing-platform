import { z } from "zod";

/**
 * Centralized environment validation for the shared database package.
 * Libraries should not mutate process state at import time, so callers own env loading.
 */
const databaseEnvSchema = z.object({
  DATABASE_URL: z.string().url("DATABASE_URL must be a valid connection string"),
});

export type DatabaseEnv = Readonly<{
  DATABASE_URL: string;
}>;

let cachedDatabaseEnv: DatabaseEnv | null = null;

export function getDatabaseEnv(): DatabaseEnv {
  cachedDatabaseEnv ??= databaseEnvSchema.parse(process.env);

  return cachedDatabaseEnv;
}
