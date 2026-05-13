import type { Booking, NewBooking } from "@repo/db";
import type {
  BookingPricingComputation,
  BookingPriceSnapshot,
  BookingServiceInput,
  BookingTransaction,
  LockedEventRecord,
} from "./booking.types.js";
import {
  BookingDataIntegrityError,
  BookingEventAlreadyStartedError,
  BookingEventNotFoundError,
  BookingInsufficientInventoryError,
  BookingInvalidQuantityError,
  BookingInvalidUserEmailError,
} from "./booking.errors.js";
import { and, bookings, eq, events, gte, sql } from "@repo/db";
import { calculatePrice, type RuleWeightMap } from "../pricing/index.js";
import {
  normaliseCurrencyInput,
  normaliseNowDate,
} from "../pricing/pricing.utils.js";

const EMAIL_PATTERN = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;
const ONE_HOUR_IN_MS = 60 * 60 * 1000;
const CURRENCY_FACTOR = 100;

export function normaliseBookingQuantity(quantity: number): number {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new BookingInvalidQuantityError(quantity);
  }

  return quantity;
}

export function normaliseBookingUserEmail(userEmail: string): string {
  const normalizedUserEmail = userEmail.trim().toLowerCase();

  if (!EMAIL_PATTERN.test(normalizedUserEmail)) {
    throw new BookingInvalidUserEmailError(userEmail);
  }

  return normalizedUserEmail;
}

export function assertEventIsBookable(event: LockedEventRecord, now: Date): void {
  if (event.eventDate.getTime() <= now.getTime()) {
    throw new BookingEventAlreadyStartedError(event.id, event.eventDate);
  }
}

export function getRemainingTickets(event: LockedEventRecord): number {
  return event.totalTickets - event.bookedTickets;
}

export function assertInventoryAvailable(
  event: LockedEventRecord,
  quantity: number,
): void {
  const remainingTickets = getRemainingTickets(event);

  if (remainingTickets < quantity) {
    throw new BookingInsufficientInventoryError(quantity, remainingTickets, event.id);
  }
}

export function formatCurrencyForStorage(value: number): string {
  return (Math.round(value * CURRENCY_FACTOR) / CURRENCY_FACTOR).toFixed(2);
}

export function calculateBookingTotal(
  unitPrice: number,
  quantity: number,
): number {
  const unitPriceInMinorUnits = Math.round(unitPrice * CURRENCY_FACTOR);

  return unitPriceInMinorUnits * quantity / CURRENCY_FACTOR;
}

export function normaliseBookingNow(now: Date): Date {
  return normaliseNowDate(now);
}

export function normaliseStoredCurrency(value: number | string, label: string): number {
  return normaliseCurrencyInput(value, label);
}

export async function getLockedEventForBooking(
  tx: BookingTransaction,
  eventId: string,
): Promise<LockedEventRecord> {
  const [event] = await tx
    .select({
      basePrice: events.basePrice,
      bookedTickets: events.bookedTickets,
      ceilingPrice: events.ceilingPrice,
      currentPrice: events.currentPrice,
      eventDate: events.eventDate,
      floorPrice: events.floorPrice,
      id: events.id,
      name: events.name,
      totalTickets: events.totalTickets,
    })
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1)
    .for("update");

  if (!event) {
    throw new BookingEventNotFoundError(eventId);
  }

  return event;
}

export async function getRecentBookingCount(
  tx: BookingTransaction,
  eventId: string,
  now: Date,
): Promise<number> {
  const demandWindowStart = new Date(now.getTime() - ONE_HOUR_IN_MS);

  const [result] = await tx
    .select({
      count: sql<number>`count(*)::int`,
    })
    .from(bookings)
    .where(
      and(
        eq(bookings.eventId, eventId),
        gte(bookings.createdAt, demandWindowStart),
      ),
    );

  return result?.count ?? 0;
}

export function calculateCurrentBookingPrice(
  event: LockedEventRecord,
  recentBookingsInLastHour: number,
  quantity: number,
  now: Date,
  pricingWeights: RuleWeightMap,
): BookingPriceSnapshot {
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
    finalPrice: pricing.finalPrice,
    pricing,
    totalPrice: calculateBookingTotal(pricing.finalPrice, quantity),
    unitPrice: pricing.finalPrice,
  };
}

export function calculateUpdatedEventPrice(
  event: LockedEventRecord,
  recentBookingsInLastHour: number,
  quantity: number,
  now: Date,
  pricingWeights: RuleWeightMap,
): number {
  return calculatePrice({
    basePrice: event.basePrice,
    bookedTickets: event.bookedTickets + quantity,
    ceilingPrice: event.ceilingPrice,
    eventDate: event.eventDate,
    floorPrice: event.floorPrice,
    now,
    recentBookingsInLastHour: recentBookingsInLastHour + 1,
    totalTickets: event.totalTickets,
    weights: pricingWeights,
  }).finalPrice;
}

export function calculateBookingPricing(
  event: LockedEventRecord,
  recentBookingsInLastHour: number,
  quantity: number,
  now: Date,
  pricingWeights: RuleWeightMap,
): BookingPricingComputation {
  return {
    currentBookingPrice: calculateCurrentBookingPrice(
      event,
      recentBookingsInLastHour,
      quantity,
      now,
      pricingWeights,
    ),
    updatedEventPrice: calculateUpdatedEventPrice(
      event,
      recentBookingsInLastHour,
      quantity,
      now,
      pricingWeights,
    ),
  };
}

export function buildNewBookingRecord(
  input: BookingServiceInput,
  normalizedUserEmail: string,
  unitPrice: number,
  now: Date,
): NewBooking {
  return {
    createdAt: now,
    eventId: input.eventId,
    pricePaid: formatCurrencyForStorage(unitPrice),
    quantity: input.quantity,
    userEmail: normalizedUserEmail,
  };
}

export async function createBookingRecord(
  tx: BookingTransaction,
  newBooking: NewBooking,
): Promise<Booking> {
  const [createdBooking] = await tx.insert(bookings).values(newBooking).returning();

  if (!createdBooking) {
    throw new BookingDataIntegrityError(
      "Booking insert did not return a created row.",
    );
  }

  return createdBooking;
}

export async function updateEventInventoryAndPrice(
  tx: BookingTransaction,
  eventId: string,
  bookedTickets: number,
  currentPrice: number,
): Promise<void> {
  const [updatedEvent] = await tx
    .update(events)
    .set({
      bookedTickets,
      currentPrice: formatCurrencyForStorage(currentPrice),
    })
    .where(eq(events.id, eventId))
    .returning({
      id: events.id,
    });

  if (!updatedEvent) {
    throw new BookingDataIntegrityError(
      "Event update failed after booking insert.",
      { eventId },
    );
  }
}
