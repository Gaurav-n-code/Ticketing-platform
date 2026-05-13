import { PRICING_RULE_ADJUSTMENTS, PRICING_THRESHOLDS } from "../pricing.constants.js";
import type { PricingRuleContext, PricingRuleResult } from "../pricing.types.js";
import {
  getRemainingTicketsRatio,
  roundAdjustment,
} from "../pricing.utils.js";

export function evaluateInventoryRule(
  context: PricingRuleContext,
  weight: number,
): PricingRuleResult {
  const remainingRatio = getRemainingTicketsRatio(
    context.totalTickets,
    context.bookedTickets,
  );
  const isScarce = remainingRatio < PRICING_THRESHOLDS.inventoryRemainingRatio;
  const adjustment = isScarce
    ? PRICING_RULE_ADJUSTMENTS.inventoryScarcity
    : 0;
  const weightedAdjustment = roundAdjustment(adjustment * weight);

  return {
    adjustment,
    applied: weightedAdjustment > 0,
    name: "inventory",
    reason: isScarce
      ? "Remaining ticket inventory is below the scarcity threshold."
      : "Remaining ticket inventory is above the scarcity threshold.",
    weight,
    weightedAdjustment,
  };
}
