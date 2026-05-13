import type {
  PricingEngineInput,
  PricingRuleContext,
  RuleWeightMap,
} from "../../src/pricing/pricing.types.js";

export const FIXED_NOW = new Date("2026-05-01T12:00:00.000Z");

export const DEFAULT_WEIGHTS = {
  demand: 1,
  inventory: 1,
  time: 1,
} as const satisfies RuleWeightMap;

export function createPricingContext(
  overrides: Partial<PricingRuleContext> = {},
): PricingRuleContext {
  return {
    basePrice: 100,
    bookedTickets: 10,
    ceilingPrice: 180,
    eventDate: new Date("2026-06-15T18:00:00.000Z"),
    floorPrice: 80,
    now: new Date(FIXED_NOW.getTime()),
    recentBookingsInLastHour: 2,
    totalTickets: 100,
    ...overrides,
  };
}

export function createPricingInput(
  overrides: Partial<PricingEngineInput> = {},
): PricingEngineInput {
  return {
    basePrice: 100,
    bookedTickets: 10,
    ceilingPrice: 180,
    eventDate: new Date("2026-06-15T18:00:00.000Z"),
    floorPrice: 80,
    now: new Date(FIXED_NOW.getTime()),
    recentBookingsInLastHour: 2,
    totalTickets: 100,
    weights: DEFAULT_WEIGHTS,
    ...overrides,
  };
}
