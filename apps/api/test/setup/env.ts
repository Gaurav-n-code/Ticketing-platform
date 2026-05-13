import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { config as loadDotEnv } from "dotenv";

const setupDirectory = dirname(fileURLToPath(import.meta.url));
const apiDirectory = resolve(setupDirectory, "..", "..");
const repositoryRoot = resolve(apiDirectory, "..", "..");

const envCandidates = [
  resolve(apiDirectory, ".env.test.local"),
  resolve(apiDirectory, ".env.test"),
  resolve(apiDirectory, ".env"),
  resolve(repositoryRoot, ".env.test.local"),
  resolve(repositoryRoot, ".env.test"),
  resolve(repositoryRoot, ".env"),
];

for (const envFilePath of envCandidates) {
  if (!existsSync(envFilePath)) {
    continue;
  }

  loadDotEnv({
    override: false,
    path: envFilePath,
  });
}
