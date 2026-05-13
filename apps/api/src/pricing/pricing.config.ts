import type { ApiEnv } from "../config/env.js";
import { DEFAULT_PRICING_WEIGHTS } from "./pricing.constants.js";
import type { RuleWeightMap } from "./pricing.types.js";

/**
 * Converts validated runtime env values into pricing-engine configuration.
 * The engine itself stays pure by accepting the returned weights directly.
 */
export function getPricingWeightsFromEnv(apiEnv: ApiEnv): RuleWeightMap {
  return {
    demand: apiEnv.PRICING_DEMAND_WEIGHT ?? DEFAULT_PRICING_WEIGHTS.demand,
    inventory:
      apiEnv.PRICING_INVENTORY_WEIGHT ?? DEFAULT_PRICING_WEIGHTS.inventory,
    time: apiEnv.PRICING_TIME_WEIGHT ?? DEFAULT_PRICING_WEIGHTS.time,
  };
}
