import type { DatabaseClient, PricingRules } from "@repo/db";
import type {
  PricingBreakdown,
  PricingInputValue,
  PricingRuleName,
  RuleWeightMap,
} from "../pricing/index.js";

export type EventsPaginationInput = Readonly<{
  page: number;
  pageSize: number;
}>;

export type CreateEventInput = Readonly<{
  basePrice: PricingInputValue;
  ceilingPrice: PricingInputValue;
  description: string;
  eventDate: Date;
  floorPrice: PricingInputValue;
  name: string;
  pricingRules: PricingRules;
  totalTickets: number;
  venue: string;
}>;

export type EventPricingResponse = Readonly<{
  appliedRules: ReadonlyArray<PricingRuleName>;
  basePrice: number;
  breakdown: PricingBreakdown;
  demandAdjustment: number;
  finalPrice: number;
  inventoryAdjustment: number;
  timeAdjustment: number;
  weightedAdjustment: number;
}>;

export type EventListItem = Readonly<{
  currentPrice: number;
  eventDate: string;
  id: string;
  name: string;
  remainingTickets: number;
  venue: string;
}>;

export type EventDetail = Readonly<{
  bookedTickets: number;
  createdAt: string;
  description: string;
  eventDate: string;
  id: string;
  name: string;
  pricing: EventPricingResponse;
  pricingRules: PricingRules;
  remainingTickets: number;
  totalTickets: number;
  updatedAt: string;
  venue: string;
}>;

export type EventsPaginationMeta = Readonly<{
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}>;

export type ApiItemResponse<T> = Readonly<{
  data: T;
}>;

export type ApiPaginatedResponse<T> = Readonly<{
  data: ReadonlyArray<T>;
  pagination: EventsPaginationMeta;
}>;

export type EventsServiceDependencies = Readonly<{
  db: DatabaseClient;
  nowProvider?: () => Date;
  pricingWeights: RuleWeightMap;
}>;

export type EventsService = Readonly<{
  createEvent: (input: CreateEventInput) => Promise<EventDetail>;
  getEventById: (eventId: string) => Promise<EventDetail>;
  listUpcomingEvents: (
    input: EventsPaginationInput,
  ) => Promise<ApiPaginatedResponse<EventListItem>>;
}>;
