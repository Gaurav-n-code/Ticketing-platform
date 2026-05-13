import { getDb, type DatabaseClient } from "@repo/db";
import { Router, type Router as ExpressRouter } from "express";
import { env, type ApiEnv } from "../config/env.js";
import {
  getPricingWeightsFromEnv,
  type RuleWeightMap,
} from "../pricing/index.js";
import { createEventsController } from "./events.controller.js";
import { createEventsService } from "./events.service.js";

type EventsRouterDependencies = Readonly<{
  db: DatabaseClient;
  pricingWeights: RuleWeightMap;
  writeApiKey: string;
}>;

/**
 * Event management routes.
 * Controllers stay focused on HTTP concerns while the service owns database and pricing work.
 */
export function createEventsRouter(
  dependencies: EventsRouterDependencies,
): ExpressRouter {
  const eventsRouter: ExpressRouter = Router();

  const eventsService = createEventsService({
    db: dependencies.db,
    pricingWeights: dependencies.pricingWeights,
  });

  const eventsController = createEventsController({
    service: eventsService,
    writeApiKey: dependencies.writeApiKey,
  });

  eventsRouter.get("/", eventsController.listEvents);
  eventsRouter.get("/:id", eventsController.getEventById);
  eventsRouter.post("/", eventsController.createEvent);

  return eventsRouter;
}

function createDefaultEventsRouter(apiEnv: ApiEnv): ExpressRouter {
  return createEventsRouter({
    db: getDb(),
    pricingWeights: getPricingWeightsFromEnv(apiEnv),
    writeApiKey: apiEnv.EVENTS_WRITE_API_KEY,
  });
}

export const eventsRouter: ExpressRouter = createDefaultEventsRouter(env);
