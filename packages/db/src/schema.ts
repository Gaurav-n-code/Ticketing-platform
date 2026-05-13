import { relations, sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export type PricingRuleConfig = Readonly<{
  enabled: boolean;
  weight: number;
  description?: string;
  threshold?: number;
  daysBeforeEvent?: number;
  lookbackWindowMinutes?: number;
}>;

export type PricingRules = Readonly<{
  timeBased: PricingRuleConfig;
  demandBased: PricingRuleConfig;
  inventoryBased: PricingRuleConfig;
}>;

export const events = pgTable(
  "events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description").notNull(),
    venue: varchar("venue", { length: 255 }).notNull(),
    eventDate: timestamp("event_date", {
      mode: "date",
      withTimezone: true,
    }).notNull(),
    totalTickets: integer("total_tickets").notNull(),
    bookedTickets: integer("booked_tickets").notNull().default(0),
    basePrice: numeric("base_price", {
      precision: 10,
      scale: 2,
    }).notNull(),
    currentPrice: numeric("current_price", {
      precision: 10,
      scale: 2,
    }).notNull(),
    floorPrice: numeric("floor_price", {
      precision: 10,
      scale: 2,
    }).notNull(),
    ceilingPrice: numeric("ceiling_price", {
      precision: 10,
      scale: 2,
    }).notNull(),
    pricingRules: jsonb("pricing_rules").$type<PricingRules>().notNull(),
    createdAt: timestamp("created_at", {
      mode: "date",
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", {
      mode: "date",
      withTimezone: true,
    })
      .defaultNow()
      .$onUpdateFn(() => new Date())
      .notNull(),
  },
  (table) => [
    index("events_event_date_idx").on(table.eventDate),
    index("events_created_at_idx").on(table.createdAt),
    index("events_current_price_idx").on(table.currentPrice),
    index("events_updated_at_idx").on(table.updatedAt),
    check(
      "events_name_non_empty_check",
      sql`char_length(trim(${table.name})) > 0`,
    ),
    check(
      "events_description_non_empty_check",
      sql`char_length(trim(${table.description})) > 0`,
    ),
    check(
      "events_venue_non_empty_check",
      sql`char_length(trim(${table.venue})) > 0`,
    ),
    check("events_total_tickets_positive_check", sql`${table.totalTickets} > 0`),
    check(
      "events_booked_tickets_range_check",
      sql`${table.bookedTickets} >= 0 AND ${table.bookedTickets} <= ${table.totalTickets}`,
    ),
    check("events_base_price_positive_check", sql`${table.basePrice} >= 0`),
    check("events_current_price_positive_check", sql`${table.currentPrice} >= 0`),
    check("events_floor_price_positive_check", sql`${table.floorPrice} >= 0`),
    check("events_ceiling_price_positive_check", sql`${table.ceilingPrice} >= 0`),
    check(
      "events_price_bounds_check",
      sql`${table.floorPrice} <= ${table.basePrice}
        AND ${table.floorPrice} <= ${table.currentPrice}
        AND ${table.basePrice} <= ${table.ceilingPrice}
        AND ${table.currentPrice} <= ${table.ceilingPrice}`,
    ),
    check(
      "events_pricing_rules_shape_check",
      sql`jsonb_typeof(${table.pricingRules}) = 'object'
        AND ${table.pricingRules} ? 'timeBased'
        AND ${table.pricingRules} ? 'demandBased'
        AND ${table.pricingRules} ? 'inventoryBased'`,
    ),
  ],
);

export const bookings = pgTable(
  "bookings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, {
        onDelete: "restrict",
        onUpdate: "cascade",
      }),
    userEmail: varchar("user_email", { length: 320 }).notNull(),
    quantity: integer("quantity").notNull(),
    pricePaid: numeric("price_paid", {
      precision: 10,
      scale: 2,
    }).notNull(),
    createdAt: timestamp("created_at", {
      mode: "date",
      withTimezone: true,
    })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("bookings_event_id_idx").on(table.eventId),
    index("bookings_user_email_idx").on(table.userEmail),
    index("bookings_created_at_idx").on(table.createdAt),
    index("bookings_event_created_at_idx").on(table.eventId, table.createdAt),
    check(
      "bookings_user_email_format_check",
      sql`${table.userEmail} ~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\\.[A-Z]{2,}$'`,
    ),
    check("bookings_quantity_positive_check", sql`${table.quantity} > 0`),
    check("bookings_price_paid_positive_check", sql`${table.pricePaid} >= 0`),
  ],
);

export const eventsRelations = relations(events, ({ many }) => ({
  bookings: many(bookings),
}));

export const bookingsRelations = relations(bookings, ({ one }) => ({
  event: one(events, {
    fields: [bookings.eventId],
    references: [events.id],
  }),
}));

export const databaseSchema = {
  bookings,
  bookingsRelations,
  events,
  eventsRelations,
};

export type Event = typeof events.$inferSelect;
export type NewEvent = typeof events.$inferInsert;
export type Booking = typeof bookings.$inferSelect;
export type NewBooking = typeof bookings.$inferInsert;
