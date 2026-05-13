import { getDb, type DatabaseClient } from "@repo/db";
import { Router, type Router as ExpressRouter } from "express";
import { env, type ApiEnv } from "../config/env.js";
import { createSeedController } from "./seed.controller.js";
import { createSeedService } from "./seed.service.js";

type SeedRouterDependencies = Readonly<{
  db: DatabaseClient;
  writeApiKey: string;
}>;

/**
 * Seed route for bootstrapping local/demo data through the API.
 * The underlying seed logic is idempotent and skips existing sample events.
 */
export function createSeedRouter(
  dependencies: SeedRouterDependencies,
): ExpressRouter {
  const seedRouter: ExpressRouter = Router();

  const seedService = createSeedService({
    db: dependencies.db,
  });

  const seedController = createSeedController({
    service: seedService,
    writeApiKey: dependencies.writeApiKey,
  });

  seedRouter.post("/", seedController.runSeed);

  return seedRouter;
}

function createDefaultSeedRouter(apiEnv: ApiEnv): ExpressRouter {
  return createSeedRouter({
    db: getDb(),
    writeApiKey: apiEnv.SEED_API_KEY,
  });
}

export const seedRouter: ExpressRouter = createDefaultSeedRouter(env);
