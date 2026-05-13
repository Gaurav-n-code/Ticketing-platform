import { resolve } from "node:path";
import { config } from "dotenv";

/**
 * Load database-related env files in a predictable order.
 * Package-local `.env` wins, while the repo-root `.env` acts as a convenient fallback.
 *
 * @param {string} packageDirectory
 */
export function loadDatabaseEnvFiles(packageDirectory) {
  config({
    path: resolve(packageDirectory, "../../.env"),
  });

  config({
    path: resolve(packageDirectory, ".env"),
    override: true,
  });
}
