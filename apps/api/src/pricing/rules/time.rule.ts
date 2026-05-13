import { PRICING_RULE_ADJUSTMENTS, PRICING_THRESHOLDS } from "../pricing.constants.js";
import type { PricingRuleContext, PricingRuleResult } from "../pricing.types.js";
import {
  getTimeUntilEventInMs,
  roundAdjustment,
} from "../pricing.utils.js";

export function evaluateTimeRule(
  context: PricingRuleContext,
  weight: number,
): PricingRuleResult {
  const timeUntilEventInMs = getTimeUntilEventInMs(context.eventDate, context.now);

  let adjustment = 0;
  let reason = "Event is more than 7 days away.";

  if (timeUntilEventInMs > 0 && timeUntilEventInMs <= PRICING_THRESHOLDS.tomorrowInMs) {
    adjustment = PRICING_RULE_ADJUSTMENTS.timeTomorrow;
    reason = "Event starts within the next 24 hours.";
  } else if (
    timeUntilEventInMs > PRICING_THRESHOLDS.tomorrowInMs &&
    timeUntilEventInMs <= PRICING_THRESHOLDS.sevenDaysInMs
  ) {
    adjustment = PRICING_RULE_ADJUSTMENTS.timeWithinSevenDays;
    reason = "Event starts within the next 7 days.";
  } else if (timeUntilEventInMs <= 0) {
    reason = "Event has already started or passed.";
  }

  const weightedAdjustment = roundAdjustment(adjustment * weight);

  return {
    adjustment,
    applied: weightedAdjustment > 0,
    name: "time",
    reason,
    weight,
    weightedAdjustment,
  };
}
