import type { BookingService, BookingServiceDependencies, BookingServiceInput } from "./booking.types.js";
import {
  BookingTransactionError,
  isBookingServiceError,
} from "./booking.errors.js";
import {
  assertEventIsBookable,
  assertInventoryAvailable,
  buildNewBookingRecord,
  calculateBookingPricing,
  createBookingRecord,
  getLockedEventForBooking,
  getRecentBookingCount,
  getRemainingTickets,
  normaliseBookingNow,
  normaliseBookingQuantity,
  normaliseBookingUserEmail,
  normaliseStoredCurrency,
  updateEventInventoryAndPrice,
} from "./booking.utils.js";

/**
 * Creates a reusable booking service with explicit dependencies for easier testing.
 * The service serializes concurrent bookings per event by locking the event row
 * inside a single transaction before checking inventory and writing changes.
 */
export function createBookingService(
  dependencies: BookingServiceDependencies,
): BookingService {
  const nowProvider = dependencies.nowProvider ?? (() => new Date());

  return {
    async createBooking(input: BookingServiceInput) {
      const quantity = normaliseBookingQuantity(input.quantity);
      const normalizedUserEmail = normaliseBookingUserEmail(input.userEmail);

      try {
        return await dependencies.db.transaction(async (tx) => {
          const now = normaliseBookingNow(nowProvider());
          const lockedEvent = await getLockedEventForBooking(tx, input.eventId);

          assertEventIsBookable(lockedEvent, now);
          assertInventoryAvailable(lockedEvent, quantity);

          const recentBookingsInLastHour = await getRecentBookingCount(
            tx,
            lockedEvent.id,
            now,
          );

          const pricingComputation = calculateBookingPricing(
            lockedEvent,
            recentBookingsInLastHour,
            quantity,
            now,
            dependencies.pricingWeights,
          );
          const updatedBookedTickets = lockedEvent.bookedTickets + quantity;

          const createdBooking = await createBookingRecord(
            tx,
            buildNewBookingRecord(
              {
                ...input,
                quantity,
                userEmail: normalizedUserEmail,
              },
              normalizedUserEmail,
              pricingComputation.currentBookingPrice.unitPrice,
              now,
            ),
          );

          await updateEventInventoryAndPrice(
            tx,
            lockedEvent.id,
            updatedBookedTickets,
            pricingComputation.updatedEventPrice,
          );

          return {
            booking: createdBooking,
            eventId: lockedEvent.id,
            previousEventPrice: normaliseStoredCurrency(
              lockedEvent.currentPrice,
              "currentPrice",
            ),
            priceSnapshot: pricingComputation.currentBookingPrice,
            remainingTickets: getRemainingTickets(lockedEvent) - quantity,
            updatedBookedTickets,
            updatedCurrentPrice: pricingComputation.updatedEventPrice,
          };
        });
      } catch (error: unknown) {
        if (isBookingServiceError(error)) {
          throw error;
        }

        throw new BookingTransactionError(
          "Booking transaction failed unexpectedly.",
          { cause: error },
        );
      }
    },
  };
}
