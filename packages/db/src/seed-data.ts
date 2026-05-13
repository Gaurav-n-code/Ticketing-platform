import { desc, eq, inArray, sql } from "drizzle-orm";
import type { DatabaseClient } from "./client.js";
import {
  bookings,
  events,
  type NewBooking,
  type NewEvent,
  type PricingRuleConfig,
  type PricingRules,
} from "./schema.js";

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}

function addHours(date: Date, hours: number): Date {
  return new Date(date.getTime() + hours * 60 * 60 * 1000);
}

type PricingRulesOverrides = Readonly<{
  demandBased?: Partial<PricingRuleConfig>;
  inventoryBased?: Partial<PricingRuleConfig>;
  timeBased?: Partial<PricingRuleConfig>;
}>;

export type SeedEventDefinition = Readonly<{
  bookings: ReadonlyArray<Omit<NewBooking, "eventId">>;
  event: NewEvent;
}>;

export type SeedSampleDataResult = Readonly<{
  createdBookings: number;
  createdEvents: number;
  latestSeededEventNames: ReadonlyArray<string>;
  skippedEventNames: ReadonlyArray<string>;
  totalEventsAfterSeed: number;
}>;

const SEED_TRANSACTION_LOCK_ID = 7_152_026;

function createPricingRules(overrides?: PricingRulesOverrides): PricingRules {
  return {
    timeBased: {
      enabled: true,
      weight: 0.2,
      description: "Raises prices as the event date gets closer.",
      daysBeforeEvent: 7,
      ...overrides?.timeBased,
    },
    demandBased: {
      enabled: true,
      weight: 0.15,
      description: "Raises prices when bookings accelerate quickly.",
      threshold: 10,
      lookbackWindowMinutes: 60,
      ...overrides?.demandBased,
    },
    inventoryBased: {
      enabled: true,
      weight: 0.25,
      description: "Raises prices as inventory becomes scarce.",
      threshold: 20,
      ...overrides?.inventoryBased,
    },
  };
}

export function buildSeedEvents(now: Date): ReadonlyArray<SeedEventDefinition> {
  return [
    {
      event: {
        name: "Bengaluru Tech Summit 2026",
        description:
          "A two-day conference for product, engineering, and AI leaders with live demos and breakout sessions.",
        venue: "Bangalore International Exhibition Centre",
        eventDate: addDays(now, 45),
        totalTickets: 1200,
        bookedTickets: 315,
        basePrice: "2499.00",
        currentPrice: "2849.00",
        floorPrice: "1999.00",
        ceilingPrice: "3999.00",
        pricingRules: createPricingRules(),
      },
      bookings: [
        {
          userEmail: "priya.shah@example.com",
          quantity: 2,
          pricePaid: "2699.00",
          createdAt: addDays(now, -4),
        },
        {
          userEmail: "rahul.menon@example.com",
          quantity: 3,
          pricePaid: "2749.00",
          createdAt: addDays(now, -2),
        },
        {
          userEmail: "events.team@example.com",
          quantity: 310,
          pricePaid: "2499.00",
          createdAt: addDays(now, -10),
        },
      ],
    },
    {
      event: {
        name: "Mumbai Indie Music Night",
        description:
          "A waterfront live music experience featuring emerging indie artists, food pop-ups, and immersive lighting.",
        venue: "NSCI Dome",
        eventDate: addDays(now, 12),
        totalTickets: 650,
        bookedTickets: 522,
        basePrice: "1499.00",
        currentPrice: "1899.00",
        floorPrice: "1199.00",
        ceilingPrice: "2499.00",
        pricingRules: createPricingRules({
          demandBased: {
            weight: 0.2,
            threshold: 18,
          },
          inventoryBased: {
            weight: 0.3,
            threshold: 25,
          },
        }),
      },
      bookings: [
        {
          userEmail: "booking.lead@example.com",
          quantity: 500,
          pricePaid: "1599.00",
          createdAt: addDays(now, -14),
        },
        {
          userEmail: "neha.verma@example.com",
          quantity: 4,
          pricePaid: "1799.00",
          createdAt: addHours(now, -20),
        },
        {
          userEmail: "tanya.gupta@example.com",
          quantity: 18,
          pricePaid: "1899.00",
          createdAt: addHours(now, -6),
        },
      ],
    },
    {
      event: {
        name: "Delhi Food & Culture Carnival",
        description:
          "A family-friendly outdoor festival celebrating regional food, craft stalls, chef showcases, and live performances.",
        venue: "Jawaharlal Nehru Stadium Grounds",
        eventDate: addDays(now, 28),
        totalTickets: 2500,
        bookedTickets: 980,
        basePrice: "899.00",
        currentPrice: "999.00",
        floorPrice: "699.00",
        ceilingPrice: "1499.00",
        pricingRules: createPricingRules({
          timeBased: {
            weight: 0.1,
            daysBeforeEvent: 10,
          },
          inventoryBased: {
            weight: 0.15,
            threshold: 15,
          },
        }),
      },
      bookings: [
        {
          userEmail: "festival.partner@example.com",
          quantity: 900,
          pricePaid: "899.00",
          createdAt: addDays(now, -12),
        },
        {
          userEmail: "aarav.kapoor@example.com",
          quantity: 30,
          pricePaid: "949.00",
          createdAt: addDays(now, -1),
        },
        {
          userEmail: "isha.nanda@example.com",
          quantity: 50,
          pricePaid: "999.00",
          createdAt: addHours(now, -3),
        },
      ],
    },
    {
      event: {
        name: "Hyderabad Startup Demo Day",
        description:
          "A curated pitch and networking event for founders, investors, and operator communities across South India.",
        venue: "HITEX Exhibition Center",
        eventDate: addDays(now, 3),
        totalTickets: 400,
        bookedTickets: 372,
        basePrice: "1999.00",
        currentPrice: "2799.00",
        floorPrice: "1699.00",
        ceilingPrice: "3299.00",
        pricingRules: createPricingRules({
          timeBased: {
            weight: 0.35,
            daysBeforeEvent: 3,
          },
          demandBased: {
            weight: 0.25,
            threshold: 12,
          },
        }),
      },
      bookings: [
        {
          userEmail: "organizer.block@example.com",
          quantity: 350,
          pricePaid: "1999.00",
          createdAt: addDays(now, -20),
        },
        {
          userEmail: "founder.circle@example.com",
          quantity: 12,
          pricePaid: "2499.00",
          createdAt: addHours(now, -10),
        },
        {
          userEmail: "angel.network@example.com",
          quantity: 10,
          pricePaid: "2799.00",
          createdAt: addHours(now, -2),
        },
      ],
    },
  ];
}

export async function seedSampleData(
  db: DatabaseClient,
  now: Date = new Date(),
): Promise<SeedSampleDataResult> {
  const seedEvents = buildSeedEvents(now);

  let createdEvents = 0;
  let createdBookings = 0;
  const latestSeededEventNames: string[] = [];
  const skippedEventNames: string[] = [];

  await db.transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(${SEED_TRANSACTION_LOCK_ID})`,
    );

    const eventNames = seedEvents.map((definition) => definition.event.name);
    const existingEvents = await tx
      .select({
        id: events.id,
        name: events.name,
      })
      .from(events)
      .where(inArray(events.name, eventNames));
    const existingByName = new Map(
      existingEvents.map((event) => [event.name, event.id]),
    );

    for (const definition of seedEvents) {
      const existingEventId = existingByName.get(definition.event.name);

      if (existingEventId) {
        skippedEventNames.push(definition.event.name);
        continue;
      }

      const [insertedEvent] = await tx
        .insert(events)
        .values(definition.event)
        .returning({
          id: events.id,
          name: events.name,
        });

      if (!insertedEvent) {
        throw new Error("Failed to insert seeded event.");
      }

      createdEvents += 1;
      latestSeededEventNames.push(insertedEvent.name);
      existingByName.set(insertedEvent.name, insertedEvent.id);

      const eventBookings = definition.bookings.map((booking) => ({
        ...booking,
        eventId: insertedEvent.id,
      }));

      if (eventBookings.length > 0) {
        await tx.insert(bookings).values(eventBookings);
        createdBookings += eventBookings.length;
      }
    }
  });

  const totalEventsAfterSeed = await db
    .select({
      count: sql<number>`count(*)::int`,
    })
    .from(events);

  return {
    createdBookings,
    createdEvents,
    latestSeededEventNames,
    skippedEventNames,
    totalEventsAfterSeed: totalEventsAfterSeed[0]?.count ?? 0,
  };
}

export async function getSeededEventSummaries(db: DatabaseClient) {
  return db.query.events.findMany({
    orderBy: [desc(events.eventDate)],
    with: {
      bookings: true,
    },
  });
}

export async function getEventBookingCount(
  db: DatabaseClient,
  eventId: string,
): Promise<number> {
  const [result] = await db
    .select({
      count: sql<number>`count(*)::int`,
    })
    .from(bookings)
    .where(eq(bookings.eventId, eventId));

  return result?.count ?? 0;
}
