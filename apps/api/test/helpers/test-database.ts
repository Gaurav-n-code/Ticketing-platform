import { randomUUID } from "node:crypto";
import { z } from "zod";
import {
  bookings,
  createDatabaseClient,
  createSqlClient,
  eq,
  events,
  sql,
  type DatabaseClient,
  type NewEvent,
} from "@repo/db";

const testDatabaseEnvSchema = z.object({
  DATABASE_URL: z.string().url().optional(),
  TEST_DATABASE_URL: z.string().url().optional(),
});

const defaultPricingRules = {
  demandBased: {
    description: "Increase price for rapid demand spikes.",
    enabled: true,
    lookbackWindowMinutes: 60,
    threshold: 10,
    weight: 1,
  },
  inventoryBased: {
    description: "Increase price when inventory becomes scarce.",
    enabled: true,
    threshold: 20,
    weight: 1,
  },
  timeBased: {
    daysBeforeEvent: 7,
    description: "Increase price as the event approaches.",
    enabled: true,
    weight: 1,
  },
} as const satisfies NewEvent["pricingRules"];

export type ApiIntegrationTestDatabase = Readonly<{
  close: () => Promise<void>;
  db: DatabaseClient;
}>;

export type BookingConcurrencyEventFixture = Readonly<{
  cleanup: () => Promise<void>;
  eventId: string;
  totalTickets: number;
}>;

export type PersistedBookingRecord = Readonly<{
  createdAt: Date;
  eventId: string;
  id: string;
  pricePaid: string;
  quantity: number;
  userEmail: string;
}>;

function resolveTestDatabaseUrl(): string {
  const env = testDatabaseEnvSchema.parse(process.env);
  const databaseUrl = env.TEST_DATABASE_URL ?? env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error(
      "TEST_DATABASE_URL is required for booking integration tests. DATABASE_URL may be used as a fallback only when intentionally pointing to a test database.",
    );
  }

  const databaseName = new URL(databaseUrl).pathname.replace(/^\//, "");

  if (
    env.TEST_DATABASE_URL === undefined &&
    !databaseName.toLowerCase().includes("test")
  ) {
    throw new Error(
      "Refusing to run booking integration tests against a non-test database. Set TEST_DATABASE_URL explicitly.",
    );
  }

  return databaseUrl;
}

export function createApiIntegrationTestDatabase(): ApiIntegrationTestDatabase {
  const sqlClient = createSqlClient(resolveTestDatabaseUrl());
  const db = createDatabaseClient(sqlClient);

  return {
    close: async () => {
      await sqlClient.end({ timeout: 5 });
    },
    db,
  };
}

export async function assertBookingSchemaReady(
  db: DatabaseClient,
): Promise<void> {
  await db.select({ id: events.id }).from(events).limit(1);
}

export async function createBookingConcurrencyEventFixture(
  db: DatabaseClient,
  now: Date,
): Promise<BookingConcurrencyEventFixture> {
  const eventId = randomUUID();
  const eventRecord: NewEvent = {
    basePrice: "100.00",
    bookedTickets: 4,
    ceilingPrice: "300.00",
    currentPrice: "100.00",
    description: "Temporary event fixture for booking concurrency verification.",
    eventDate: new Date(now.getTime() + 24 * 60 * 60 * 1000),
    floorPrice: "80.00",
    id: eventId,
    name: `Booking Concurrency Test ${eventId}`,
    pricingRules: defaultPricingRules,
    totalTickets: 5,
    venue: "Integration Test Venue",
  };

  await db.insert(events).values(eventRecord);

  return {
    cleanup: async () => {
      await db.delete(bookings).where(eq(bookings.eventId, eventId));
      await db.delete(events).where(eq(events.id, eventId));
    },
    eventId,
    totalTickets: eventRecord.totalTickets,
  };
}

export async function getEventInventoryState(
  db: DatabaseClient,
  eventId: string,
): Promise<Readonly<{
  bookedTickets: number;
  totalTickets: number;
}>> {
  const [eventRecord] = await db
    .select({
      bookedTickets: events.bookedTickets,
      totalTickets: events.totalTickets,
    })
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);

  if (!eventRecord) {
    throw new Error(`Expected test event ${eventId} to exist.`);
  }

  return eventRecord;
}

export async function getBookingAggregateState(
  db: DatabaseClient,
  eventId: string,
): Promise<Readonly<{
  bookingCount: number;
  totalBookedQuantity: number;
}>> {
  const [result] = await db
    .select({
      bookingCount: sql<number>`count(*)::int`,
      totalBookedQuantity: sql<number>`coalesce(sum(${bookings.quantity}), 0)::int`,
    })
    .from(bookings)
    .where(eq(bookings.eventId, eventId));

  return {
    bookingCount: result?.bookingCount ?? 0,
    totalBookedQuantity: result?.totalBookedQuantity ?? 0,
  };
}

export async function getPersistedBookingRecord(
  db: DatabaseClient,
  bookingId: string,
): Promise<PersistedBookingRecord | null> {
  const [bookingRecord] = await db
    .select({
      createdAt: bookings.createdAt,
      eventId: bookings.eventId,
      id: bookings.id,
      pricePaid: bookings.pricePaid,
      quantity: bookings.quantity,
      userEmail: bookings.userEmail,
    })
    .from(bookings)
    .where(eq(bookings.id, bookingId))
    .limit(1);

  return bookingRecord ?? null;
}

export async function listPersistedBookingsForEvent(
  db: DatabaseClient,
  eventId: string,
): Promise<ReadonlyArray<PersistedBookingRecord>> {
  return db
    .select({
      createdAt: bookings.createdAt,
      eventId: bookings.eventId,
      id: bookings.id,
      pricePaid: bookings.pricePaid,
      quantity: bookings.quantity,
      userEmail: bookings.userEmail,
    })
    .from(bookings)
    .where(eq(bookings.eventId, eventId));
}

export async function cleanupEventFixture(
  db: DatabaseClient,
  eventId: string,
): Promise<void> {
  await db.delete(bookings).where(eq(bookings.eventId, eventId));
  await db.delete(events).where(eq(events.id, eventId));
}
