import type { Booking, DatabaseClient } from "@repo/db";
import type { RuleWeightMap } from "../pricing/index.js";
import type {
  BookingCreationResult,
  BookingService,
  BookingServiceInput,
} from "./booking.types.js";

export type BookingsPaginationInput = Readonly<{
  bookingId?: string | undefined;
  eventId?: string | undefined;
  page: number;
  pageSize: number;
  userEmail?: string | undefined;
}>;

export type BookingEventSummary = Readonly<{
  currentPrice: number;
  eventDate: string;
  name: string;
  venue: string;
}>;

export type BookingHistoryItem = Readonly<{
  createdAt: string;
  event: BookingEventSummary | null;
  eventId: string;
  id: string;
  pricePaid: number;
  quantity: number;
  userEmail: string;
}>;

export type BookingConfirmationResponse = Readonly<{
  booking: Readonly<{
    createdAt: string;
    eventId: string;
    id: string;
    pricePaid: number;
    quantity: number;
    userEmail: string;
  }>;
  pricing: Readonly<{
    appliedRules: ReadonlyArray<string>;
    finalPrice: number;
    priceBreakdown: BookingCreationResult["priceSnapshot"]["pricing"]["breakdown"];
    totalPrice: number;
    unitPrice: number;
    weightedAdjustment: number;
  }>;
  remainingTickets: number;
  updatedBookedTickets: number;
  updatedCurrentPrice: number;
}>;

export type BookingsPaginationMeta = Readonly<{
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
  pagination: BookingsPaginationMeta;
}>;

export type BookingsApiServiceDependencies = Readonly<{
  bookingService: BookingService;
  db: DatabaseClient;
  nowProvider?: () => Date;
  pricingWeights: RuleWeightMap;
}>;

export type BookingsApiService = Readonly<{
  createBooking: (
    input: BookingServiceInput,
  ) => Promise<BookingConfirmationResponse>;
  listBookings: (
    input: BookingsPaginationInput,
  ) => Promise<ApiPaginatedResponse<BookingHistoryItem>>;
}>;

export type BookingRow = Readonly<
  Pick<
    Booking,
    "createdAt" | "eventId" | "id" | "pricePaid" | "quantity" | "userEmail"
  > & {
    eventBasePrice: string | null;
    eventBookedTickets: number | null;
    eventCeilingPrice: string | null;
    eventDate: Date | null;
    eventFloorPrice: string | null;
    eventName: string | null;
    eventTotalTickets: number | null;
    eventVenue: string | null;
  }
>;
