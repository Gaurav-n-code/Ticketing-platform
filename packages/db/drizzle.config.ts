import { fileURLToPath } from "node:url";
import { defineConfig } from "drizzle-kit";
import { loadDatabaseEnvFiles } from "./load-env.mjs";

/**
 * Load local package env first, then fall back to the repo root env file for convenience.
 */
const packageDirectory = fileURLToPath(new URL(".", import.meta.url));

loadDatabaseEnvFiles(packageDirectory);

const databaseUrl = process.env["DATABASE_URL"];

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required to run Drizzle commands.");
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url: databaseUrl,
  },
  verbose: true,
  strict: true,
});
