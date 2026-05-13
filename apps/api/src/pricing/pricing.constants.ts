export const PRICING_RULE_ADJUSTMENTS = {
  demandSpike: 0.15,
  inventoryScarcity: 0.25,
  timeTomorrow: 0.5,
  timeWithinSevenDays: 0.2,
} as const;

export const PRICING_THRESHOLDS = {
  demandBookingsLastHour: 10,
  inventoryRemainingRatio: 0.2,
  sevenDaysInMs: 7 * 24 * 60 * 60 * 1000,
  tomorrowInMs: 24 * 60 * 60 * 1000,
} as const;

export const DEFAULT_PRICING_WEIGHTS = {
  demand: 1,
  inventory: 1,
  time: 1,
} as const;

export const ADJUSTMENT_PRECISION = 6;
export const CURRENCY_PRECISION = 2;
