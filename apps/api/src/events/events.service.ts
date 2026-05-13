import {
  eq,
  events,
  gt,
  sql,
  type NewEvent,
} from "@repo/db";
import { calculatePrice } from "../pricing/index.js";
import {
  normaliseCurrencyInput,
  normaliseEventDate,
  normaliseNowDate,
} from "../pricing/pricing.utils.js";
import {
  EventDataIntegrityError,
  EventInvalidEventDateError,
  EventNotFoundError,
} from "./events.errors.js";
import {
  createEventPricingResponse,
  getRecentBookingCountForEvent,
  getRecentBookingCountsForEvents,
  getRemainingTickets,
} from "./events.utils.js";
import type {
  ApiPaginatedResponse,
  CreateEventInput,
  EventDetail,
  EventListItem,
  EventsPaginationInput,
  EventsService,
  EventsServiceDependencies,
} from "./events.types.js";

function mapEventListItem(
  event: typeof events.$inferSelect,
  currentPrice: number,
): EventListItem {
  return {
    currentPrice,
    eventDate: event.eventDate.toISOString(),
    id: event.id,
    name: event.name,
    remainingTickets: getRemainingTickets(event),
    venue: event.venue,
  };
}

function createUpcomingEventFilter(now: Date) {
  return gt(events.eventDate, now);
}

function mapEventDetail(
  event: typeof events.$inferSelect,
  pricing: ReturnType<typeof createEventPricingResponse>,
): EventDetail {
  return {
    bookedTickets: event.bookedTickets,
    createdAt: event.createdAt.toISOString(),
    description: event.description,
    eventDate: event.eventDate.toISOString(),
    id: event.id,
    name: event.name,
    pricing,
    pricingRules: event.pricingRules,
    remainingTickets: getRemainingTickets(event),
    totalTickets: event.totalTickets,
    updatedAt: event.updatedAt.toISOString(),
    venue: event.venue,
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

function createNewEventRecord(
  input: CreateEventInput,
  now: Date,
  pricingWeights: EventsServiceDependencies["pricingWeights"],
): NewEvent {
  const eventDate = normaliseEventDate(input.eventDate);

  if (eventDate.getTime() <= now.getTime()) {
    throw new EventInvalidEventDateError(eventDate);
  }

  const basePrice = normaliseCurrencyInput(input.basePrice, "basePrice");
  const floorPrice = normaliseCurrencyInput(input.floorPrice, "floorPrice");
  const ceilingPrice = normaliseCurrencyInput(input.ceilingPrice, "ceilingPrice");

  const initialPrice = calculatePrice({
    basePrice,
    bookedTickets: 0,
    ceilingPrice,
    eventDate,
    floorPrice,
    now,
    recentBookingsInLastHour: 0,
    totalTickets: input.totalTickets,
    weights: pricingWeights,
  }).finalPrice;

  return {
    basePrice: basePrice.toFixed(2),
    bookedTickets: 0,
    ceilingPrice: ceilingPrice.toFixed(2),
    currentPrice: initialPrice.toFixed(2),
    description: input.description,
    eventDate,
    floorPrice: floorPrice.toFixed(2),
    name: input.name,
    pricingRules: input.pricingRules,
    totalTickets: input.totalTickets,
    venue: input.venue,
  };
}

export function createEventsService(
  dependencies: EventsServiceDependencies,
): EventsService {
  const nowProvider = dependencies.nowProvider ?? (() => new Date());

  return {
    async listUpcomingEvents(
      input: EventsPaginationInput,
    ): Promise<ApiPaginatedResponse<EventListItem>> {
      const now = normaliseNowDate(nowProvider());
      const offset = (input.page - 1) * input.pageSize;

      const [eventRecords, totalResult] = await Promise.all([
        dependencies.db
          .select()
          .from(events)
          .where(createUpcomingEventFilter(now))
          .orderBy(events.eventDate)
          .limit(input.pageSize)
          .offset(offset),
        dependencies.db
          .select({
            count: sql<number>`count(*)::int`,
          })
          .from(events)
          .where(createUpcomingEventFilter(now)),
      ]);

      const recentBookingCounts = await getRecentBookingCountsForEvents(
        dependencies.db,
        eventRecords.map((event) => event.id),
        now,
      );

      return {
        data: eventRecords.map((event) =>
          mapEventListItem(
            event,
            createEventPricingResponse(
              event,
              recentBookingCounts.get(event.id) ?? 0,
              now,
              dependencies.pricingWeights,
            ).finalPrice,
          ),
        ),
        pagination: createPaginationMeta(
          input.page,
          input.pageSize,
          totalResult[0]?.count ?? 0,
        ),
      };
    },

    async getEventById(eventId: string): Promise<EventDetail> {
      const now = normaliseNowDate(nowProvider());

      const [event] = await dependencies.db
        .select()
        .from(events)
        .where(eq(events.id, eventId))
        .limit(1);

      if (!event) {
        throw new EventNotFoundError(eventId);
      }

      const recentBookingCount = await getRecentBookingCountForEvent(
        dependencies.db,
        event.id,
        now,
      );

      return mapEventDetail(
        event,
        createEventPricingResponse(
          event,
          recentBookingCount,
          now,
          dependencies.pricingWeights,
        ),
      );
    },

    async createEvent(input: CreateEventInput): Promise<EventDetail> {
      const now = normaliseNowDate(nowProvider());
      const newEvent = createNewEventRecord(input, now, dependencies.pricingWeights);

      const [createdEvent] = await dependencies.db
        .insert(events)
        .values(newEvent)
        .returning();

      if (!createdEvent) {
        throw new EventDataIntegrityError(
          "Event insert did not return a created row.",
        );
      }

      return mapEventDetail(
        createdEvent,
        createEventPricingResponse(
          createdEvent,
          0,
          now,
          dependencies.pricingWeights,
        ),
      );
    },
  };
}
