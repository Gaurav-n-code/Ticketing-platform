/**
 * Public entry point for the shared database package.
 * Consumers should import from `@repo/db` instead of deep-linking into source files.
 */
export { and, asc, desc, eq, gt, gte, inArray, sql } from "drizzle-orm";
export {
  closeDatabaseConnection,
  createDatabaseClient,
  createSqlClient,
  getDb,
  getSqlClient,
} from "./client.js";
export type { DatabaseClient, SqlClient } from "./client.js";
export * from "./schema.js";
export * from "./seed-data.js";
export { getDatabaseEnv } from "./env.js";
export type { DatabaseEnv } from "./env.js";
