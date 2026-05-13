import type { Booking, DatabaseClient, Event } from "@repo/db";
import type { PricingResult, RuleWeightMap } from "../pricing/index.js";

export type BookingTransaction = Parameters<
  Parameters<DatabaseClient["transaction"]>[0]
>[0];

export type BookingServiceInput = Readonly<{
  eventId: string;
  quantity: number;
  userEmail: string;
}>;

export type BookingServiceDependencies = Readonly<{
  db: DatabaseClient;
  nowProvider?: () => Date;
  pricingWeights: RuleWeightMap;
}>;

export type LockedEventRecord = Pick<
  Event,
  | "basePrice"
  | "bookedTickets"
  | "ceilingPrice"
  | "currentPrice"
  | "eventDate"
  | "floorPrice"
  | "id"
  | "name"
  | "totalTickets"
>;

export type BookingPriceSnapshot = Readonly<{
  finalPrice: number;
  pricing: PricingResult;
  totalPrice: number;
  unitPrice: number;
}>;

export type BookingPricingComputation = Readonly<{
  currentBookingPrice: BookingPriceSnapshot;
  updatedEventPrice: number;
}>;

export type BookingCreationResult = Readonly<{
  booking: Booking;
  eventId: string;
  previousEventPrice: number;
  remainingTickets: number;
  updatedBookedTickets: number;
  updatedCurrentPrice: number;
  priceSnapshot: BookingPriceSnapshot;
}>;

export type BookingService = Readonly<{
  createBooking: (input: BookingServiceInput) => Promise<BookingCreationResult>;
}>;
