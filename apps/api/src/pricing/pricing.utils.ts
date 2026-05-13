import { ADJUSTMENT_PRECISION, CURRENCY_PRECISION } from "./pricing.constants.js";
import type {
  PricingEngineInput,
  PricingInputValue,
  PricingRuleContext,
  RuleWeightMap,
} from "./pricing.types.js";

const NUMERIC_INPUT_PATTERN = /^[+-]?(?:\d+\.?\d*|\.\d+)$/;

function roundToPrecision(value: number, precision: number): number {
  const factor = 10 ** precision;

  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function roundCurrency(value: number): number {
  return roundToPrecision(value, CURRENCY_PRECISION);
}

export function roundAdjustment(value: number): number {
  return roundToPrecision(value, ADJUSTMENT_PRECISION);
}

export function clampPrice(
  value: number,
  floorPrice: number,
  ceilingPrice: number,
): number {
  return Math.min(Math.max(value, floorPrice), ceilingPrice);
}

export function normaliseCurrencyInput(
  value: PricingInputValue,
  label: string,
): number {
  const parsedValue = normaliseNumericInput(value, label);

  return roundCurrency(parsedValue);
}

export function normaliseNumericInput(
  value: PricingInputValue,
  label: string,
): number {
  let parsedValue: number;

  if (typeof value === "number") {
    parsedValue = value;
  } else {
    const trimmedValue = value.trim();

    if (!NUMERIC_INPUT_PATTERN.test(trimmedValue)) {
      throw new Error(`${label} must be a numeric value.`);
    }

    parsedValue = Number(trimmedValue);
  }

  if (!Number.isFinite(parsedValue)) {
    throw new Error(`${label} must be a finite numeric value.`);
  }

  return parsedValue;
}

export function normaliseEventDate(eventDate: Date | string): Date {
  const parsedDate =
    eventDate instanceof Date
      ? new Date(eventDate.getTime())
      : new Date(eventDate);

  if (Number.isNaN(parsedDate.getTime())) {
    throw new Error("eventDate must be a valid date.");
  }

  return parsedDate;
}

export function normaliseNowDate(now?: Date): Date {
  const resolvedNow = now ? new Date(now.getTime()) : new Date();

  if (Number.isNaN(resolvedNow.getTime())) {
    throw new Error("now must be a valid date.");
  }

  return resolvedNow;
}

export function getRemainingTicketsRatio(
  totalTickets: number,
  bookedTickets: number,
): number {
  const remainingTickets = Math.max(totalTickets - bookedTickets, 0);

  return remainingTickets / totalTickets;
}

export function getTimeUntilEventInMs(eventDate: Date, now: Date): number {
  return eventDate.getTime() - now.getTime();
}

export function assertValidWeights(weights: RuleWeightMap): void {
  const entries = Object.entries(weights) as ReadonlyArray<
    readonly [keyof RuleWeightMap, number]
  >;

  for (const [ruleName, weight] of entries) {
    if (!Number.isFinite(weight)) {
      throw new Error(`${ruleName} weight must be a finite number.`);
    }

    if (weight < 0) {
      throw new Error(`${ruleName} weight cannot be negative.`);
    }
  }
}

export function assertValidPricingContext(
  context: PricingRuleContext,
): void {
  if (context.totalTickets <= 0) {
    throw new Error("totalTickets must be greater than 0.");
  }

  if (!Number.isInteger(context.totalTickets)) {
    throw new Error("totalTickets must be an integer.");
  }

  if (context.bookedTickets < 0 || !Number.isInteger(context.bookedTickets)) {
    throw new Error("bookedTickets must be a non-negative integer.");
  }

  if (context.bookedTickets > context.totalTickets) {
    throw new Error("bookedTickets cannot exceed totalTickets.");
  }

  if (context.recentBookingsInLastHour < 0) {
    throw new Error("recentBookingsInLastHour cannot be negative.");
  }

  if (!Number.isInteger(context.recentBookingsInLastHour)) {
    throw new Error("recentBookingsInLastHour must be an integer.");
  }

  if (Number.isNaN(context.eventDate.getTime())) {
    throw new Error("eventDate must be a valid date.");
  }

  if (Number.isNaN(context.now.getTime())) {
    throw new Error("now must be a valid date.");
  }

  const basePrice = context.basePrice;
  const floorPrice = context.floorPrice;
  const ceilingPrice = context.ceilingPrice;

  if (floorPrice > basePrice) {
    throw new Error("floorPrice cannot exceed basePrice.");
  }

  if (ceilingPrice < basePrice) {
    throw new Error("ceilingPrice cannot be less than basePrice.");
  }
}

export function createPricingRuleContext(
  input: Omit<PricingEngineInput, "weights">,
): PricingRuleContext {
  const context: PricingRuleContext = {
    basePrice: normaliseCurrencyInput(input.basePrice, "basePrice"),
    bookedTickets: input.bookedTickets,
    ceilingPrice: normaliseCurrencyInput(input.ceilingPrice, "ceilingPrice"),
    eventDate: normaliseEventDate(input.eventDate),
    floorPrice: normaliseCurrencyInput(input.floorPrice, "floorPrice"),
    now: normaliseNowDate(input.now),
    recentBookingsInLastHour: input.recentBookingsInLastHour,
    totalTickets: input.totalTickets,
  };

  assertValidPricingContext(context);

  return context;
}
