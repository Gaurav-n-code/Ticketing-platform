import { getDb, type DatabaseClient } from "@repo/db";
import { Router, type Router as ExpressRouter } from "express";
import { env, type ApiEnv } from "../config/env.js";
import {
  getPricingWeightsFromEnv,
  type RuleWeightMap,
} from "../pricing/index.js";
import { createAnalyticsController } from "./analytics.controller.js";
import { createAnalyticsService } from "./analytics.service.js";

type AnalyticsRouterDependencies = Readonly<{
  db: DatabaseClient;
  pricingWeights: RuleWeightMap;
}>;

/**
 * Analytics routes expose aggregate ticketing and revenue insights while
 * reusing the live pricing engine for current dynamic price calculations.
 */
export function createAnalyticsRouter(
  dependencies: AnalyticsRouterDependencies,
): ExpressRouter {
  const analyticsRouter: ExpressRouter = Router();

  const analyticsService = createAnalyticsService({
    db: dependencies.db,
    pricingWeights: dependencies.pricingWeights,
  });

  const analyticsController = createAnalyticsController({
    service: analyticsService,
  });

  analyticsRouter.get("/summary", analyticsController.getSummaryAnalytics);
  analyticsRouter.get("/events/:id", analyticsController.getEventAnalytics);

  return analyticsRouter;
}

function createDefaultAnalyticsRouter(apiEnv: ApiEnv): ExpressRouter {
  return createAnalyticsRouter({
    db: getDb(),
    pricingWeights: getPricingWeightsFromEnv(apiEnv),
  });
}

export const analyticsRouter: ExpressRouter =
  createDefaultAnalyticsRouter(env);
