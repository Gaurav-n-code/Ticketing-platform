import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { getDatabaseEnv } from "./env.js";
import { databaseSchema } from "./schema.js";

/**
 * Shared PostgreSQL client helpers.
 * Connections are created lazily so importing the package does not open sockets during builds or tests.
 */
export type SqlClient = ReturnType<typeof postgres>;

export function createDatabaseClient(sqlClient: SqlClient) {
  return drizzle(sqlClient, { schema: databaseSchema });
}

export type DatabaseClient = ReturnType<typeof createDatabaseClient>;

let sqlClient: SqlClient | null = null;
let databaseClient: DatabaseClient | null = null;

export function createSqlClient(databaseUrl: string): SqlClient {
  return postgres(databaseUrl, {
    max: 10,
    prepare: false,
  });
}

export function getSqlClient(): SqlClient {
  const { DATABASE_URL } = getDatabaseEnv();

  sqlClient ??= createSqlClient(DATABASE_URL);

  return sqlClient;
}

export function getDb(): DatabaseClient {
  databaseClient ??= createDatabaseClient(getSqlClient());

  return databaseClient;
}

export async function closeDatabaseConnection(): Promise<void> {
  if (sqlClient === null) {
    return;
  }

  await sqlClient.end({ timeout: 5 });

  sqlClient = null;
  databaseClient = null;
}
