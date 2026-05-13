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
import {
  BookingInsufficientInventoryError,
  createBookingService,
} from "../../src/bookings/index.js";
import type { BookingCreationResult } from "../../src/bookings/index.js";
import type { RuleWeightMap } from "../../src/pricing/index.js";
import {
  assertBookingSchemaReady,
  createApiIntegrationTestDatabase,
  createBookingConcurrencyEventFixture,
  getBookingAggregateState,
  getEventInventoryState,
  type ApiIntegrationTestDatabase,
  type BookingConcurrencyEventFixture,
} from "../helpers/test-database.js";

type AttemptResult =
  | Readonly<{
      status: "fulfilled";
      value: BookingCreationResult;
    }>
  | Readonly<{
      reason: unknown;
      status: "rejected";
    }>;

const pricingWeights: RuleWeightMap = {
  demand: 1,
  inventory: 1,
  time: 1,
};

const fixedNow = new Date("2030-01-15T10:00:00.000Z");

async function settleBookingAttempt(
  bookingAttempt: Promise<BookingCreationResult>,
): Promise<AttemptResult> {
  try {
    const value = await bookingAttempt;

    return {
      status: "fulfilled",
      value,
    };
  } catch (error: unknown) {
    return {
      reason: error,
      status: "rejected",
    };
  }
}

describe.sequential("booking service concurrency", () => {
  let database: ApiIntegrationTestDatabase | null = null;
  let db: DatabaseClient | null = null;
  let fixture: BookingConcurrencyEventFixture | null = null;

  beforeAll(async () => {
    database = createApiIntegrationTestDatabase();
    db = database.db;
    await assertBookingSchemaReady(db);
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
    if (database !== null) {
      await database.close();
    }
  });

  it("allows exactly one booking when only one ticket remains", async () => {
    if (db === null || fixture === null) {
      throw new Error("Expected a booking fixture to be created before the test.");
    }

    const bookingService = createBookingService({
      db,
      nowProvider: () => fixedNow,
      pricingWeights,
    });

    const [firstAttempt, secondAttempt] = await Promise.all([
      settleBookingAttempt(
        bookingService.createBooking({
          eventId: fixture.eventId,
          quantity: 1,
          userEmail: "winner.one@example.com",
        }),
      ),
      settleBookingAttempt(
        bookingService.createBooking({
          eventId: fixture.eventId,
          quantity: 1,
          userEmail: "winner.two@example.com",
        }),
      ),
    ]);

    const results = [firstAttempt, secondAttempt];
    const successfulAttempts = results.filter(
      (result): result is Extract<AttemptResult, { status: "fulfilled" }> =>
        result.status === "fulfilled",
    );
    const failedAttempts = results.filter(
      (result): result is Extract<AttemptResult, { status: "rejected" }> =>
        result.status === "rejected",
    );

    expect(successfulAttempts).toHaveLength(1);
    expect(failedAttempts).toHaveLength(1);

    const failedAttempt = failedAttempts[0];
    expect(failedAttempt?.reason).toBeInstanceOf(
      BookingInsufficientInventoryError,
    );

    const inventoryState = await getEventInventoryState(db, fixture.eventId);
    expect(inventoryState.bookedTickets).toBe(inventoryState.totalTickets);
    expect(inventoryState.bookedTickets).toBeLessThanOrEqual(
      inventoryState.totalTickets,
    );

    const bookingAggregateState = await getBookingAggregateState(
      db,
      fixture.eventId,
    );
    expect(bookingAggregateState.bookingCount).toBe(1);
    expect(bookingAggregateState.totalBookedQuantity).toBe(1);

    const successfulBooking = successfulAttempts[0]?.value;
    expect(successfulBooking?.remainingTickets).toBe(0);
    expect(successfulBooking?.updatedBookedTickets).toBe(
      inventoryState.totalTickets,
    );
  });
});
