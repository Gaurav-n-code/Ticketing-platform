import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
} from "vitest";
import type { DatabaseClient } from "@repo/db";
import type {
  AnalyticsSummaryResponse,
  ApiItemResponse as AnalyticsItemResponse,
  EventAnalyticsResponse,
} from "../../src/analytics/analytics.types.js";
import type {
  ApiItemResponse as BookingsItemResponse,
  ApiPaginatedResponse as BookingsPaginatedResponse,
  BookingConfirmationResponse,
  BookingHistoryItem,
} from "../../src/bookings/bookings.types.js";
import type {
  ApiItemResponse as EventsItemResponse,
  EventDetail,
} from "../../src/events/events.types.js";
import {
  assertBookingSchemaReady,
  cleanupEventFixture,
  createApiIntegrationTestDatabase,
  getBookingAggregateState,
  getEventInventoryState,
  getPersistedBookingRecord,
  type ApiIntegrationTestDatabase,
} from "../helpers/test-database.js";
import {
  createApiTestServer,
  getTestEventsWriteApiKey,
  type ApiTestServer,
} from "../helpers/test-server.js";

type CreatedEventResponse = EventsItemResponse<EventDetail>;
type CreatedBookingResponse = BookingsItemResponse<BookingConfirmationResponse>;
type BookingsListResponse = BookingsPaginatedResponse<BookingHistoryItem>;
type EventAnalyticsApiResponse = AnalyticsItemResponse<EventAnalyticsResponse>;
type SummaryAnalyticsApiResponse = AnalyticsItemResponse<AnalyticsSummaryResponse>;

const fixedNow = new Date("2030-01-15T10:00:00.000Z");

function createEventPayload() {
  return {
    basePrice: "100.00",
    ceilingPrice: "250.00",
    description: "Integration booking flow event.",
    eventDate: new Date(fixedNow.getTime() + 2 * 24 * 60 * 60 * 1000).toISOString(),
    floorPrice: "80.00",
    name: `Integration Flow Event ${Date.now()}`,
    totalTickets: 50,
    venue: "API Integration Hall",
  };
}

describe.sequential("booking flow API integration", () => {
  let database: ApiIntegrationTestDatabase | null = null;
  let db: DatabaseClient | null = null;
  let server: ApiTestServer | null = null;
  const createdEventIds: string[] = [];

  beforeAll(async () => {
    database = createApiIntegrationTestDatabase();
    db = database.db;
    await assertBookingSchemaReady(db);
    server = await createApiTestServer({
      db,
      envOverrides: {
        PRICING_DEMAND_WEIGHT: 1,
        PRICING_INVENTORY_WEIGHT: 1,
        PRICING_TIME_WEIGHT: 1,
      },
    });
  });

  afterEach(async () => {
    if (db === null) {
      return;
    }

    while (createdEventIds.length > 0) {
      const eventId = createdEventIds.pop();

      if (eventId) {
        await cleanupEventFixture(db, eventId);
      }
    }
  });

  afterAll(async () => {
    if (server !== null) {
      await server.close();
    }

    if (database !== null) {
      await database.close();
    }
  });

  it("completes booking flow and updates booking history plus analytics", async () => {
    if (db === null || server === null) {
      throw new Error("Expected integration test dependencies to be initialized.");
    }

    const {
      body: initialSummary,
      response: initialSummaryResponse,
    } = await server.requestJson<SummaryAnalyticsApiResponse>(
      "/api/analytics/summary",
    );
    const {
      body: createdEventBody,
      response: createEventResponse,
    } = await server.requestJson<CreatedEventResponse>("/api/events", {
      body: JSON.stringify(createEventPayload()),
      headers: {
        "content-type": "application/json",
        "x-api-key": getTestEventsWriteApiKey(),
      },
      method: "POST",
    });

    expect(initialSummaryResponse.status).toBe(200);
    expect(createEventResponse.status).toBe(201);

    const createdEvent = createdEventBody.data;
    createdEventIds.push(createdEvent.id);
    const {
      response: summaryBeforeBookingResponse,
    } = await server.requestJson<SummaryAnalyticsApiResponse>(
      "/api/analytics/summary",
    );

    expect(summaryBeforeBookingResponse.status).toBe(200);

    const { body: bookingBody, response: bookingResponse } =
      await server.requestJson<CreatedBookingResponse>("/api/bookings", {
        body: JSON.stringify({
          eventId: createdEvent.id,
          quantity: 3,
          userEmail: "integration.buyer@example.com",
        }),
        headers: {
          "content-type": "application/json",
        },
        method: "POST",
      });

    expect(bookingResponse.status).toBe(201);
    expect(bookingBody.data.booking.eventId).toBe(createdEvent.id);
    expect(bookingBody.data.booking.quantity).toBe(3);
    expect(bookingBody.data.booking.userEmail).toBe(
      "integration.buyer@example.com",
    );
    expect(bookingBody.data.pricing.totalPrice).toBe(
      bookingBody.data.booking.pricePaid * bookingBody.data.booking.quantity,
    );
    expect(bookingBody.data.remainingTickets).toBe(47);

    const [
      bookingsListResult,
      eventAnalyticsResult,
      summaryAnalyticsResult,
      persistedBooking,
      inventoryState,
      bookingAggregateState,
    ] = await Promise.all([
      server.requestJson<BookingsListResponse>(
        `/api/bookings?bookingId=${bookingBody.data.booking.id}&userEmail=integration.buyer%40example.com&page=1&pageSize=10`,
      ),
      server.requestJson<EventAnalyticsApiResponse>(
        `/api/analytics/events/${createdEvent.id}`,
      ),
      server.requestJson<SummaryAnalyticsApiResponse>("/api/analytics/summary"),
      getPersistedBookingRecord(db, bookingBody.data.booking.id),
      getEventInventoryState(db, createdEvent.id),
      getBookingAggregateState(db, createdEvent.id),
    ]);

    expect(bookingsListResult.response.status).toBe(200);
    expect(eventAnalyticsResult.response.status).toBe(200);
    expect(summaryAnalyticsResult.response.status).toBe(200);

    const listedBooking = bookingsListResult.body.data[0];
    expect(listedBooking).toBeDefined();
    expect(listedBooking?.id).toBe(bookingBody.data.booking.id);
    expect(listedBooking?.eventId).toBe(createdEvent.id);
    expect(listedBooking?.event?.name).toBe(createdEvent.name);
    expect(listedBooking?.event?.venue).toBe(createdEvent.venue);

    expect(persistedBooking).not.toBeNull();
    expect(persistedBooking?.quantity).toBe(3);
    expect(persistedBooking?.userEmail).toBe("integration.buyer@example.com");
    expect(Number(persistedBooking?.pricePaid ?? "0")).toBe(
      bookingBody.data.booking.pricePaid,
    );

    expect(inventoryState.bookedTickets).toBe(3);
    expect(inventoryState.totalTickets).toBe(50);

    expect(bookingAggregateState.bookingCount).toBe(1);
    expect(bookingAggregateState.totalBookedQuantity).toBe(3);

    const eventAnalytics = eventAnalyticsResult.body.data;
    expect(eventAnalytics.event.id).toBe(createdEvent.id);
    expect(eventAnalytics.totalTicketsSold).toBe(3);
    expect(eventAnalytics.remainingTickets).toBe(47);
    expect(eventAnalytics.totalRevenue).toBe(
      bookingBody.data.booking.pricePaid * bookingBody.data.booking.quantity,
    );
    expect(eventAnalytics.averageTicketPrice).toBe(
      bookingBody.data.booking.pricePaid,
    );
    expect(eventAnalytics.currentDynamicTicketPrice).toBeGreaterThanOrEqual(80);

    const finalSummary = summaryAnalyticsResult.body.data;
    expect(finalSummary.totalEvents).toBeGreaterThan(0);
    expect(finalSummary.totalBookings).toBe(initialSummary.data.totalBookings + 1);
    expect(finalSummary.totalTicketsSold).toBe(
      initialSummary.data.totalTicketsSold + 3,
    );
    expect(finalSummary.totalRevenue).toBe(
      initialSummary.data.totalRevenue + eventAnalytics.totalRevenue,
    );
    expect(finalSummary.topSellingEvent).not.toBeNull();
  });
});
