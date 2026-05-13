import type { DatabaseClient, Event } from "@repo/db";
import type { EventPricingResponse } from "../events/events.types.js";

export type AnalyticsServiceDependencies = Readonly<{
  db: DatabaseClient;
  nowProvider?: () => Date;
  pricingWeights: Readonly<{
    demand: number;
    inventory: number;
    time: number;
  }>;
}>;

export type AnalyticsEventInfo = Readonly<{
  eventDate: string;
  id: string;
  name: string;
  venue: string;
}>;

export type EventAnalyticsResponse = Readonly<{
  averageTicketPrice: number;
  currentDynamicTicketPrice: number;
  event: AnalyticsEventInfo;
  occupancyPercentage: number;
  remainingTickets: number;
  totalRevenue: number;
  totalTicketsSold: number;
  pricing: EventPricingResponse;
}>;

export type TopSellingEvent = Readonly<{
  id: string;
  name: string;
  ticketsSold: number;
}>;

export type AnalyticsSummaryResponse = Readonly<{
  averageBookingValue: number;
  topSellingEvent: TopSellingEvent | null;
  totalBookings: number;
  totalEvents: number;
  totalRevenue: number;
  totalTicketsSold: number;
}>;

export type ApiItemResponse<T> = Readonly<{
  data: T;
}>;

export type AnalyticsService = Readonly<{
  getEventAnalytics: (eventId: string) => Promise<EventAnalyticsResponse>;
  getSummaryAnalytics: () => Promise<AnalyticsSummaryResponse>;
}>;

export type EventRevenueAggregateRow = Readonly<{
  totalRevenue: string;
  totalTicketsSold: number;
}>;

export type SummaryAggregateRow = Readonly<{
  totalBookings: number;
  totalEvents: number;
  totalRevenue: string;
  totalTicketsSold: number;
}>;

export type TopSellingEventRow = Readonly<{
  id: Event["id"];
  name: Event["name"];
  ticketsSold: number;
}>;
