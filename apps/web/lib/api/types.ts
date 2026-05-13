/**
 * Shared frontend DTOs for the web-to-API boundary.
 */
export type PaginationMeta = Readonly<{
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
  pagination: PaginationMeta;
}>;

export type EventListItem = Readonly<{
  currentPrice: number;
  eventDate: string;
  id: string;
  name: string;
  remainingTickets: number;
  venue: string;
}>;

export type PricingRuleResult = Readonly<{
  adjustment: number;
  applied: boolean;
  name: string;
  reason: string;
  weight: number;
  weightedAdjustment: number;
}>;

export type EventPricingBreakdown = Readonly<{
  basePrice: number;
  boundedFinalPrice: number;
  ceilingPrice: number;
  finalMultiplier: number;
  floorPrice: number;
  rawCalculatedPrice: number;
  ruleAdjustments: Readonly<{
    demand: PricingRuleResult;
    inventory: PricingRuleResult;
    time: PricingRuleResult;
  }>;
}>;

export type EventPricing = Readonly<{
  appliedRules: ReadonlyArray<string>;
  basePrice: number;
  breakdown: EventPricingBreakdown;
  demandAdjustment: number;
  finalPrice: number;
  inventoryAdjustment: number;
  timeAdjustment: number;
  weightedAdjustment: number;
}>;

export type EventDetail = Readonly<{
  bookedTickets: number;
  createdAt: string;
  description: string;
  eventDate: string;
  id: string;
  name: string;
  pricing: EventPricing;
  pricingRules: Record<string, unknown>;
  remainingTickets: number;
  totalTickets: number;
  updatedAt: string;
  venue: string;
}>;

export type CreateBookingInput = Readonly<{
  eventId: string;
  quantity: number;
  userEmail: string;
}>;

export type BookingConfirmation = Readonly<{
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
    priceBreakdown: EventPricingBreakdown;
    totalPrice: number;
    unitPrice: number;
    weightedAdjustment: number;
  }>;
  remainingTickets: number;
  updatedBookedTickets: number;
  updatedCurrentPrice: number;
}>;

export type BookingHistoryItem = Readonly<{
  createdAt: string;
  event: Readonly<{
    currentPrice: number;
    eventDate: string;
    name: string;
    venue: string;
  }> | null;
  eventId: string;
  id: string;
  pricePaid: number;
  quantity: number;
  userEmail: string;
}>;
