import { PRICING_RULE_ADJUSTMENTS, PRICING_THRESHOLDS } from "../pricing.constants.js";
import type { PricingRuleContext, PricingRuleResult } from "../pricing.types.js";
import { roundAdjustment } from "../pricing.utils.js";

export function evaluateDemandRule(
  context: PricingRuleContext,
  weight: number,
): PricingRuleResult {
  const isHighDemand =
    context.recentBookingsInLastHour > PRICING_THRESHOLDS.demandBookingsLastHour;
  const adjustment = isHighDemand ? PRICING_RULE_ADJUSTMENTS.demandSpike : 0;
  const weightedAdjustment = roundAdjustment(adjustment * weight);

  return {
    adjustment,
    applied: weightedAdjustment > 0,
    name: "demand",
    reason: isHighDemand
      ? "Bookings in the last hour exceeded the high-demand threshold."
      : "Recent booking velocity is below the high-demand threshold.",
    weight,
    weightedAdjustment,
  };
}
