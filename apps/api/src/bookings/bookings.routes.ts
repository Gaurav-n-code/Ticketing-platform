import { getDb, type DatabaseClient } from "@repo/db";
import { Router, type Router as ExpressRouter } from "express";
import { env, type ApiEnv } from "../config/env.js";
import {
  getPricingWeightsFromEnv,
  type RuleWeightMap,
} from "../pricing/index.js";
import { createBookingService } from "./booking.service.js";
import { createBookingsController } from "./bookings.controller.js";
import { createBookingsApiService } from "./bookings.service.js";

type BookingsRouterDependencies = Readonly<{
  db: DatabaseClient;
  pricingWeights: RuleWeightMap;
}>;

/**
 * Booking routes reuse the existing concurrency-safe domain service for writes
 * and expose a paginated history endpoint for reads.
 */
export function createBookingsRouter(
  dependencies: BookingsRouterDependencies,
): ExpressRouter {
  const bookingsRouter: ExpressRouter = Router();

  const bookingDomainService = createBookingService({
    db: dependencies.db,
    pricingWeights: dependencies.pricingWeights,
  });

  const bookingsApiService = createBookingsApiService({
    bookingService: bookingDomainService,
    db: dependencies.db,
    pricingWeights: dependencies.pricingWeights,
  });

  const bookingsController = createBookingsController({
    service: bookingsApiService,
  });

  bookingsRouter.post("/", bookingsController.createBooking);
  bookingsRouter.get("/", bookingsController.listBookings);

  return bookingsRouter;
}

function createDefaultBookingsRouter(apiEnv: ApiEnv): ExpressRouter {
  return createBookingsRouter({
    db: getDb(),
    pricingWeights: getPricingWeightsFromEnv(apiEnv),
  });
}

export const bookingsRouter: ExpressRouter = createDefaultBookingsRouter(env);
