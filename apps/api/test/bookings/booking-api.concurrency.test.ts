import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";
import type { DatabaseClient } from "@repo/db";
import type { ApiItemResponse as BookingsItemResponse } from "../../src/bookings/bookings.types.js";
import { BOOKING_ERROR_CODES } from "../../src/bookings/booking.errors.js";
import type { BookingConfirmationResponse } from "../../src/bookings/bookings.types.js";
import {
  assertBookingSchemaReady,
  createApiIntegrationTestDatabase,
  createBookingConcurrencyEventFixture,
  getBookingAggregateState,
  getEventInventoryState,
  listPersistedBookingsForEvent,
  type ApiIntegrationTestDatabase,
  type BookingConcurrencyEventFixture,
} from "../helpers/test-database.js";
import {
  createApiTestServer,
  type ApiTestServer,
} from "../helpers/test-server.js";

type BookingApiErrorBody = Readonly<{
  code: string;
  details?: Readonly<Record<string, number | string>> | undefined;
  error: string;
}>;

type BookingAttemptResponse = Readonly<{
  body: BookingApiErrorBody | BookingsItemResponse<BookingConfirmationResponse>;
  response: Response;
}>;

const fixedNow = new Date("2030-01-15T10:00:00.000Z");
const firstBuyerEmail = "api.concurrent.one@example.com";
const secondBuyerEmail = "api.concurrent.two@example.com";

function isBookingSuccessResponse(
  attempt: BookingAttemptResponse,
): attempt is Readonly<{
  body: BookingsItemResponse<BookingConfirmationResponse>;
  response: Response;
}> {
  return attempt.response.status === 201;
}

function isBookingConflictResponse(
  attempt: BookingAttemptResponse,
): attempt is Readonly<{
  body: BookingApiErrorBody;
  response: Response;
}> {
  return attempt.response.status === 409;
}

describe.sequential("booking API concurrency", () => {
  let database: ApiIntegrationTestDatabase | null = null;
  let db: DatabaseClient | null = null;
  let fixture: BookingConcurrencyEventFixture | null = null;
  let server: ApiTestServer | null = null;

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

  beforeEach(async () => {
    if (db === null) {
      throw new Error("Expected a test database connection before creating fixtures.");
    }

    fixture = await createBookingConcurrencyEventFixture(db, fixedNow);
  });

  afterEach(async () => {
    if (fixture !== null) {
      await fixture.cleanup();
      fixture = null;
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

  it("allows exactly one successful booking request when one ticket remains", async () => {
    if (db === null || fixture === null || server === null) {
      throw new Error("Expected booking concurrency test dependencies to be initialized.");
    }

    const bookingPath = "/api/bookings";

    const [firstAttempt, secondAttempt] = await Promise.all([
      server.requestJson<
        BookingApiErrorBody | BookingsItemResponse<BookingConfirmationResponse>
      >(bookingPath, {
        body: JSON.stringify({
          eventId: fixture.eventId,
          quantity: 1,
          userEmail: firstBuyerEmail,
        }),
        headers: {
          "content-type": "application/json",
        },
        method: "POST",
      }),
      server.requestJson<
        BookingApiErrorBody | BookingsItemResponse<BookingConfirmationResponse>
      >(bookingPath, {
        body: JSON.stringify({
          eventId: fixture.eventId,
          quantity: 1,
          userEmail: secondBuyerEmail,
        }),
        headers: {
          "content-type": "application/json",
        },
        method: "POST",
      }),
    ]);

    const attempts = [firstAttempt, secondAttempt] as const;
    const successfulAttempts = attempts.filter(isBookingSuccessResponse);
    const failedAttempts = attempts.filter(isBookingConflictResponse);

    expect(successfulAttempts).toHaveLength(1);
    expect(failedAttempts).toHaveLength(1);

    const successfulAttempt = successfulAttempts[0];
    expect(successfulAttempt?.body.data.booking.eventId).toBe(fixture.eventId);
    expect(successfulAttempt?.body.data.booking.quantity).toBe(1);
    expect(successfulAttempt?.body.data.remainingTickets).toBe(0);
    expect(successfulAttempt?.body.data.updatedBookedTickets).toBe(
      fixture.totalTickets,
    );

    const failedAttempt = failedAttempts[0];
    expect(failedAttempt?.body.code).toBe(
      BOOKING_ERROR_CODES.insufficientInventory,
    );
    expect(failedAttempt?.body.error).toBe(
      "Not enough tickets remain to complete this booking.",
    );
    expect(failedAttempt?.body.details).toMatchObject({
      eventId: fixture.eventId,
      remainingTickets: 0,
      requestedQuantity: 1,
    });

    const [inventoryState, bookingAggregateState, persistedBookings] =
      await Promise.all([
        getEventInventoryState(db, fixture.eventId),
        getBookingAggregateState(db, fixture.eventId),
        listPersistedBookingsForEvent(db, fixture.eventId),
      ]);

    expect(inventoryState.bookedTickets).toBe(inventoryState.totalTickets);
    expect(inventoryState.bookedTickets).toBeLessThanOrEqual(
      inventoryState.totalTickets,
    );

    expect(bookingAggregateState.bookingCount).toBe(1);
    expect(bookingAggregateState.totalBookedQuantity).toBe(1);

    expect(persistedBookings).toHaveLength(1);
    const persistedBooking = persistedBookings[0];
    expect(persistedBooking?.eventId).toBe(fixture.eventId);
    expect(persistedBooking?.quantity).toBe(1);
    expect([firstBuyerEmail, secondBuyerEmail]).toContain(
      persistedBooking?.userEmail,
    );

    const winnerEmail = successfulAttempt?.body.data.booking.userEmail;
    const loserEmail =
      winnerEmail === firstBuyerEmail ? secondBuyerEmail : firstBuyerEmail;

    expect(persistedBooking?.userEmail).toBe(winnerEmail);
    expect(persistedBookings.some((booking) => booking.userEmail === loserEmail)).toBe(
      false,
    );
  });
});
