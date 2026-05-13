import {
  and,
  bookings,
  gt,
  inArray,
  sql,
  type DatabaseClient,
  type Event,
} from "@repo/db";
import { calculatePrice, type RuleWeightMap } from "../pricing/index.js";
import type { EventPricingResponse } from "./events.types.js";

const ONE_HOUR_IN_MS = 60 * 60 * 1000;

type EventRecentBookingCountRecord = Readonly<{
  count: number;
  eventId: string;
}>;

function mapRecentBookingCounts(
  counts: ReadonlyArray<EventRecentBookingCountRecord>,
): ReadonlyMap<string, number> {
  return new Map(counts.map((record) => [record.eventId, record.count]));
}

export function getRemainingTickets(
  event: Pick<Event, "bookedTickets" | "totalTickets">,
): number {
  return Math.max(event.totalTickets - event.bookedTickets, 0);
}

export function createEventPricingResponse(
  event: Pick<
    Event,
    | "basePrice"
    | "bookedTickets"
    | "ceilingPrice"
    | "eventDate"
    | "floorPrice"
    | "totalTickets"
  >,
  recentBookingsInLastHour: number,
  now: Date,
  pricingWeights: RuleWeightMap,
): EventPricingResponse {
  const pricing = calculatePrice({
    basePrice: event.basePrice,
    bookedTickets: event.bookedTickets,
    ceilingPrice: event.ceilingPrice,
    eventDate: event.eventDate,
    floorPrice: event.floorPrice,
    now,
    recentBookingsInLastHour,
    totalTickets: event.totalTickets,
    weights: pricingWeights,
  });

  return {
    appliedRules: pricing.appliedRules,
    basePrice: pricing.basePrice,
    breakdown: pricing.breakdown,
    demandAdjustment: pricing.demandAdjustment,
    finalPrice: pricing.finalPrice,
    inventoryAdjustment: pricing.inventoryAdjustment,
    timeAdjustment: pricing.timeAdjustment,
    weightedAdjustment: pricing.weightedAdjustment,
  };
}

export async function getRecentBookingCountsForEvents(
  db: DatabaseClient,
  eventIds: ReadonlyArray<string>,
  now: Date,
): Promise<ReadonlyMap<string, number>> {
  const uniqueEventIds = [...new Set(eventIds)];

  if (uniqueEventIds.length === 0) {
    return new Map();
  }

  const demandWindowStart = new Date(now.getTime() - ONE_HOUR_IN_MS);

  const counts = await db
    .select({
      count: sql<number>`count(*)::int`,
      eventId: bookings.eventId,
    })
    .from(bookings)
    .where(
      and(
        inArray(bookings.eventId, uniqueEventIds),
        gt(bookings.createdAt, demandWindowStart),
      ),
    )
    .groupBy(bookings.eventId);

  return mapRecentBookingCounts(counts);
}

export async function getRecentBookingCountForEvent(
  db: DatabaseClient,
  eventId: string,
  now: Date,
): Promise<number> {
  const counts = await getRecentBookingCountsForEvents(db, [eventId], now);

  return counts.get(eventId) ?? 0;
}
