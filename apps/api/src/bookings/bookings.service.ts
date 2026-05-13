import { and, bookings, desc, eq, events, sql } from "@repo/db";
import {
  createEventPricingResponse,
  getRecentBookingCountsForEvents,
} from "../events/events.utils.js";
import { normaliseNowDate } from "../pricing/pricing.utils.js";
import { normaliseStoredCurrency } from "./booking.utils.js";
import type {
  ApiPaginatedResponse,
  BookingConfirmationResponse,
  BookingEventSummary,
  BookingHistoryItem,
  BookingRow,
  BookingsApiService,
  BookingsApiServiceDependencies,
  BookingsPaginationInput,
} from "./bookings.types.js";
import type { BookingServiceInput } from "./booking.types.js";

function mapBookingEventSummary(
  booking: BookingRow,
  currentPrice: number,
): BookingEventSummary | null {
  if (
    booking.eventDate === null ||
    booking.eventName === null ||
    booking.eventVenue === null
  ) {
    return null;
  }

  return {
    currentPrice,
    eventDate: booking.eventDate.toISOString(),
    name: booking.eventName,
    venue: booking.eventVenue,
  };
}

function mapBookingRow(
  booking: BookingRow,
  currentPrice: number | null,
): BookingHistoryItem {
  return {
    createdAt: booking.createdAt.toISOString(),
    event:
      currentPrice === null
        ? null
        : mapBookingEventSummary(booking, currentPrice),
    eventId: booking.eventId,
    id: booking.id,
    pricePaid: normaliseStoredCurrency(booking.pricePaid, "pricePaid"),
    quantity: booking.quantity,
    userEmail: booking.userEmail,
  };
}

function createPaginationMeta(
  page: number,
  pageSize: number,
  totalItems: number,
) {
  const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / pageSize);

  return {
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1 && totalPages > 0,
    page,
    pageSize,
    totalItems,
    totalPages,
  };
}

export function createBookingsApiService(
  dependencies: BookingsApiServiceDependencies,
): BookingsApiService {
  const nowProvider = dependencies.nowProvider ?? (() => new Date());

  return {
    async createBooking(
      input: BookingServiceInput,
    ): Promise<BookingConfirmationResponse> {
      const result = await dependencies.bookingService.createBooking(input);

      return {
        booking: {
          createdAt: result.booking.createdAt.toISOString(),
          eventId: result.booking.eventId,
          id: result.booking.id,
          pricePaid: normaliseStoredCurrency(
            result.booking.pricePaid,
            "pricePaid",
          ),
          quantity: result.booking.quantity,
          userEmail: result.booking.userEmail,
        },
        pricing: {
          appliedRules: [...result.priceSnapshot.pricing.appliedRules],
          finalPrice: result.priceSnapshot.finalPrice,
          priceBreakdown: result.priceSnapshot.pricing.breakdown,
          totalPrice: result.priceSnapshot.totalPrice,
          unitPrice: result.priceSnapshot.unitPrice,
          weightedAdjustment: result.priceSnapshot.pricing.weightedAdjustment,
        },
        remainingTickets: result.remainingTickets,
        updatedBookedTickets: result.updatedBookedTickets,
        updatedCurrentPrice: result.updatedCurrentPrice,
      };
    },

    async listBookings(
      input: BookingsPaginationInput,
    ): Promise<ApiPaginatedResponse<BookingHistoryItem>> {
      const now = normaliseNowDate(nowProvider());
      const offset = (input.page - 1) * input.pageSize;
      const filters = [
        input.bookingId ? eq(bookings.id, input.bookingId) : undefined,
        input.eventId ? eq(bookings.eventId, input.eventId) : undefined,
        input.userEmail ? eq(bookings.userEmail, input.userEmail) : undefined,
      ].filter((value) => value !== undefined);
      const filter =
        filters.length === 0
          ? undefined
          : filters.length === 1
            ? filters[0]
            : and(...filters);

      const [bookingRows, totalResult] = await Promise.all([
        dependencies.db
          .select({
            createdAt: bookings.createdAt,
            eventId: bookings.eventId,
            eventBasePrice: events.basePrice,
            eventBookedTickets: events.bookedTickets,
            eventCeilingPrice: events.ceilingPrice,
            eventDate: events.eventDate,
            eventFloorPrice: events.floorPrice,
            eventName: events.name,
            eventTotalTickets: events.totalTickets,
            eventVenue: events.venue,
            id: bookings.id,
            pricePaid: bookings.pricePaid,
            quantity: bookings.quantity,
            userEmail: bookings.userEmail,
          })
          .from(bookings)
          .leftJoin(events, eq(bookings.eventId, events.id))
          .where(filter)
          .orderBy(desc(bookings.createdAt))
          .limit(input.pageSize)
          .offset(offset),
        dependencies.db
          .select({
            count: sql<number>`count(*)::int`,
          })
          .from(bookings)
          .where(filter),
      ]);

      const recentBookingCounts = await getRecentBookingCountsForEvents(
        dependencies.db,
        bookingRows.map((booking) => booking.eventId),
        now,
      );

      return {
        data: bookingRows.map((booking) => {
          if (
            booking.eventBasePrice === null ||
            booking.eventBookedTickets === null ||
            booking.eventCeilingPrice === null ||
            booking.eventDate === null ||
            booking.eventFloorPrice === null ||
            booking.eventTotalTickets === null
          ) {
            return mapBookingRow(booking, null);
          }

          const currentPrice = createEventPricingResponse(
            {
              basePrice: booking.eventBasePrice,
              bookedTickets: booking.eventBookedTickets,
              ceilingPrice: booking.eventCeilingPrice,
              eventDate: booking.eventDate,
              floorPrice: booking.eventFloorPrice,
              totalTickets: booking.eventTotalTickets,
            },
            recentBookingCounts.get(booking.eventId) ?? 0,
            now,
            dependencies.pricingWeights,
          ).finalPrice;

          return mapBookingRow(booking, currentPrice);
        }),
        pagination: createPaginationMeta(
          input.page,
          input.pageSize,
          totalResult[0]?.count ?? 0,
        ),
      };
    },
  };
}
