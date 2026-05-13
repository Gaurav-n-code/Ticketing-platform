import type { DatabaseClient } from "@repo/db";
import { createRequire } from "node:module";
import cors from "cors";
import express, { type Express, type RequestHandler } from "express";
import helmet from "helmet";

import { env, type ApiEnv } from "./config/env.js";
import { errorHandler } from "./middleware/error-handler.js";
import { notFoundHandler } from "./middleware/not-found.js";
import { logger } from "./lib/logger.js";
import { apiRouter, createApiRouter } from "./routes/index.js";
import { healthRouter } from "./routes/health.route.js";
import type { RuleWeightMap } from "./pricing/index.js";

const require = createRequire(import.meta.url);
type PinoHttpFactory = typeof import("pino-http").default;
const pinoHttp: PinoHttpFactory = require("pino-http") as PinoHttpFactory;

type AppDependencies = Readonly<{
  db: DatabaseClient;
  env: Pick<
    ApiEnv,
    | "EVENTS_WRITE_API_KEY"
    | "NODE_ENV"
    | "SEED_API_KEY"
    | "WEB_APP_ORIGIN"
    | "PRICING_DEMAND_WEIGHT"
    | "PRICING_INVENTORY_WEIGHT"
    | "PRICING_TIME_WEIGHT"
  >;
}>;

export function createApp(dependencies?: AppDependencies): Express {
  const app = express();
  const resolvedEnv = dependencies?.env ?? env;
  const pricingWeights: RuleWeightMap = {
    demand: resolvedEnv.PRICING_DEMAND_WEIGHT,
    inventory: resolvedEnv.PRICING_INVENTORY_WEIGHT,
    time: resolvedEnv.PRICING_TIME_WEIGHT,
  };

  const requestLogger: RequestHandler = pinoHttp({
    logger,
  });

  const rootHandler: RequestHandler = (_request, response): void => {
    response.status(200).json({
      message: "Event ticketing platform API",
    });
  };
  const resolvedApiRouter = dependencies
    ? createApiRouter({
      db: dependencies.db,
      env: {
        EVENTS_WRITE_API_KEY: resolvedEnv.EVENTS_WRITE_API_KEY,
        SEED_API_KEY: resolvedEnv.SEED_API_KEY,
      },
      pricingWeights,
    })
    : apiRouter;

  app.disable("x-powered-by");
  app.set("trust proxy", resolvedEnv.NODE_ENV === "production");

  app.use(
    cors({
      origin: resolvedEnv.WEB_APP_ORIGIN,
      credentials: true,
    }),
  );

  app.use(helmet());
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true, limit: "1mb" }));
  app.use(requestLogger);

  app.get("/", rootHandler);

  app.use("/health", healthRouter);
  app.use("/api", resolvedApiRouter);
  app.use("/", resolvedApiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
