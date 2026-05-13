import {
  bookings,
  desc,
  eq,
  events,
  sql,
} from "@repo/db";
import { EventNotFoundError } from "../events/events.errors.js";
import {
  createEventPricingResponse,
  getRecentBookingCountForEvent,
  getRemainingTickets,
} from "../events/events.utils.js";
import { normaliseNowDate } from "../pricing/pricing.utils.js";
import { normaliseStoredCurrency } from "../bookings/booking.utils.js";
import type {
  AnalyticsEventInfo,
  AnalyticsService,
  AnalyticsServiceDependencies,
  AnalyticsSummaryResponse,
  EventAnalyticsResponse,
  EventRevenueAggregateRow,
  SummaryAggregateRow,
  TopSellingEvent,
  TopSellingEventRow,
} from "./analytics.types.js";

function roundToTwoDecimals(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function createEventInfo(event: typeof events.$inferSelect): AnalyticsEventInfo {
  return {
    eventDate: event.eventDate.toISOString(),
    id: event.id,
    name: event.name,
    venue: event.venue,
  };
}

async function getEventRevenueAggregate(
  db: AnalyticsServiceDependencies["db"],
  eventId: string,
): Promise<EventRevenueAggregateRow> {
  const [result] = await db
    .select({
      totalRevenue:
        sql<string>`coalesce(sum((${bookings.pricePaid}::numeric * ${bookings.quantity})), 0)::text`,
      totalTicketsSold: sql<number>`coalesce(sum(${bookings.quantity}), 0)::int`,
    })
    .from(bookings)
    .where(eq(bookings.eventId, eventId));

  return {
    totalRevenue: result?.totalRevenue ?? "0",
    totalTicketsSold: result?.totalTicketsSold ?? 0,
  };
}

async function getSummaryAggregate(
  db: AnalyticsServiceDependencies["db"],
): Promise<SummaryAggregateRow> {
  const [[eventCountResult], bookingAggregateResult] = await Promise.all([
    db
      .select({
        totalEvents: sql<number>`count(*)::int`,
      })
      .from(events),
    db
      .select({
        totalBookings: sql<number>`count(*)::int`,
        totalRevenue:
          sql<string>`coalesce(sum((${bookings.pricePaid}::numeric * ${bookings.quantity})), 0)::text`,
        totalTicketsSold: sql<number>`coalesce(sum(${bookings.quantity}), 0)::int`,
      })
      .from(bookings),
  ]);

  const bookingAggregate = bookingAggregateResult[0];

  return {
    totalBookings: bookingAggregate?.totalBookings ?? 0,
    totalEvents: eventCountResult?.totalEvents ?? 0,
    totalRevenue: bookingAggregate?.totalRevenue ?? "0",
    totalTicketsSold: bookingAggregate?.totalTicketsSold ?? 0,
  };
}

async function getTopSellingEvent(
  db: AnalyticsServiceDependencies["db"],
): Promise<TopSellingEvent | null> {
  const totalTicketsSoldExpression =
    sql<number>`coalesce(sum(${bookings.quantity}), 0)::int`;

  const [result] = await db
    .select({
      id: events.id,
      name: events.name,
      ticketsSold: totalTicketsSoldExpression,
    })
    .from(events)
    .leftJoin(bookings, eq(bookings.eventId, events.id))
    .groupBy(events.id, events.name)
    .orderBy(desc(totalTicketsSoldExpression), events.name)
    .limit(1);

  if (!result || result.ticketsSold <= 0) {
    return null;
  }

  const topSellingEvent: TopSellingEventRow = {
    id: result.id,
    name: result.name,
    ticketsSold: result.ticketsSold,
  };

  return topSellingEvent;
}

export function createAnalyticsService(
  dependencies: AnalyticsServiceDependencies,
): AnalyticsService {
  const nowProvider = dependencies.nowProvider ?? (() => new Date());

  return {
    async getEventAnalytics(eventId: string): Promise<EventAnalyticsResponse> {
      const now = normaliseNowDate(nowProvider());

      const [[event], recentBookingsInLastHour, aggregate] = await Promise.all([
        dependencies.db
          .select()
          .from(events)
          .where(eq(events.id, eventId))
          .limit(1),
        getRecentBookingCountForEvent(dependencies.db, eventId, now),
        getEventRevenueAggregate(dependencies.db, eventId),
      ]);

      if (!event) {
        throw new EventNotFoundError(eventId);
      }

      const pricing = createEventPricingResponse(
        event,
        recentBookingsInLastHour,
        now,
        dependencies.pricingWeights,
      );
      const totalRevenue = normaliseStoredCurrency(
        aggregate.totalRevenue,
        "totalRevenue",
      );
      const totalTicketsSold = aggregate.totalTicketsSold;
      const averageTicketPrice =
        totalTicketsSold === 0
          ? 0
          : roundToTwoDecimals(totalRevenue / totalTicketsSold);
      const occupancyPercentage = roundToTwoDecimals(
        (event.bookedTickets / event.totalTickets) * 100,
      );

      return {
        averageTicketPrice,
        currentDynamicTicketPrice: pricing.finalPrice,
        event: createEventInfo(event),
        occupancyPercentage,
        pricing,
        remainingTickets: getRemainingTickets(event),
        totalRevenue,
        totalTicketsSold,
      };
    },

    async getSummaryAnalytics(): Promise<AnalyticsSummaryResponse> {
      const [summary, topSellingEvent] = await Promise.all([
        getSummaryAggregate(dependencies.db),
        getTopSellingEvent(dependencies.db),
      ]);

      const totalRevenue = normaliseStoredCurrency(
        summary.totalRevenue,
        "totalRevenue",
      );
      const averageBookingValue =
        summary.totalBookings === 0
          ? 0
          : roundToTwoDecimals(totalRevenue / summary.totalBookings);

      return {
        averageBookingValue,
        topSellingEvent,
        totalBookings: summary.totalBookings,
        totalEvents: summary.totalEvents,
        totalRevenue,
        totalTicketsSold: summary.totalTicketsSold,
      };
    },
  };
}
