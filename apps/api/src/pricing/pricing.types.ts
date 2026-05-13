export type PricingRuleName = "time" | "demand" | "inventory";

export type RuleWeightMap = Readonly<{
  demand: number;
  inventory: number;
  time: number;
}>;

export type PricingInputValue = number | string;

export type PricingEngineInput = Readonly<{
  basePrice: PricingInputValue;
  bookedTickets: number;
  ceilingPrice: PricingInputValue;
  eventDate: Date | string;
  floorPrice: PricingInputValue;
  now?: Date;
  recentBookingsInLastHour: number;
  totalTickets: number;
  weights: RuleWeightMap;
}>;

export type PricingRuleContext = Readonly<{
  basePrice: number;
  bookedTickets: number;
  ceilingPrice: number;
  eventDate: Date;
  floorPrice: number;
  now: Date;
  recentBookingsInLastHour: number;
  totalTickets: number;
}>;

export type PricingRuleResult = Readonly<{
  adjustment: number;
  applied: boolean;
  name: PricingRuleName;
  reason: string;
  weight: number;
  weightedAdjustment: number;
}>;

export type PricingBreakdown = Readonly<{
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

export type PricingResult = Readonly<{
  appliedRules: ReadonlyArray<PricingRuleName>;
  basePrice: number;
  breakdown: PricingBreakdown;
  demandAdjustment: number;
  finalPrice: number;
  inventoryAdjustment: number;
  timeAdjustment: number;
  weightedAdjustment: number;
}>;
