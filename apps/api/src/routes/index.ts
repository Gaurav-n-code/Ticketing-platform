import type { DatabaseClient } from "@repo/db";
import { Router, type RequestHandler } from "express";
import type { ApiEnv } from "../config/env.js";
import type { RuleWeightMap } from "../pricing/index.js";
import {
  analyticsRouter,
  createAnalyticsRouter,
} from "../analytics/analytics.routes.js";
import {
  bookingsRouter,
  createBookingsRouter,
} from "../bookings/bookings.routes.js";
import { createEventsRouter, eventsRouter } from "../events/events.routes.js";
import { createSeedRouter, seedRouter } from "../seed/seed.routes.js";

export type ApiRouterDependencies = Readonly<{
  db: DatabaseClient;
  env: Pick<ApiEnv, "EVENTS_WRITE_API_KEY" | "SEED_API_KEY">;
  pricingWeights: RuleWeightMap;
}>;

/**
 * Root API router.
 * Business routes will be mounted here as the ticketing platform features are implemented.
 */
const getApiIndex: RequestHandler = (_request, response): void => {
  response.status(200).json({
    message: "Ticketing API scaffold is ready.",
    version: "v1",
  });
};

export function createApiRouter(
  dependencies?: ApiRouterDependencies,
): Router {
  const apiRouter: Router = Router();

  apiRouter.get("/", getApiIndex);

  if (!dependencies) {
    apiRouter.use("/analytics", analyticsRouter);
    apiRouter.use("/events", eventsRouter);
    apiRouter.use("/bookings", bookingsRouter);
    apiRouter.use("/seed", seedRouter);
    return apiRouter;
  }

  apiRouter.use(
    "/analytics",
    createAnalyticsRouter({
      db: dependencies.db,
      pricingWeights: dependencies.pricingWeights,
    }),
  );
  apiRouter.use(
    "/events",
    createEventsRouter({
      db: dependencies.db,
      pricingWeights: dependencies.pricingWeights,
      writeApiKey: dependencies.env.EVENTS_WRITE_API_KEY,
    }),
  );
  apiRouter.use(
    "/bookings",
    createBookingsRouter({
      db: dependencies.db,
      pricingWeights: dependencies.pricingWeights,
    }),
  );
  apiRouter.use(
    "/seed",
    createSeedRouter({
      db: dependencies.db,
      writeApiKey: dependencies.env.SEED_API_KEY,
    }),
  );

  return apiRouter;
}

export const apiRouter: Router = createApiRouter();
