import { getDb } from "@repo/db";
import { env } from "../config/env.js";
import { getPricingWeightsFromEnv } from "../pricing/index.js";
import { createBookingService } from "./booking.service.js";

/**
 * Example integration point for a future route/controller.
 * This file is intentionally not wired into routing yet.
 */
export async function createBookingExample() {
  const bookingService = createBookingService({
    db: getDb(),
    pricingWeights: getPricingWeightsFromEnv(env),
  });

  return bookingService.createBooking({
    eventId: "00000000-0000-0000-0000-000000000000",
    quantity: 2,
    userEmail: "demo.user@example.com",
  });
}
