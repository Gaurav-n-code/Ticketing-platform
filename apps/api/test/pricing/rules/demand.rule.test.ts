import { describe, expect, it } from "vitest";
import { evaluateDemandRule } from "../../../src/pricing/rules/demand.rule.js";
import { createPricingContext } from "../pricing.fixtures.js";

describe("evaluateDemandRule", () => {
  it("applies a demand spike adjustment when bookings exceed the threshold", () => {
    const context = createPricingContext({
      recentBookingsInLastHour: 11,
    });

    const result = evaluateDemandRule(context, 1);

    expect(result.adjustment).toBe(0.15);
    expect(result.applied).toBe(true);
    expect(result.reason).toContain("exceeded the high-demand threshold");
    expect(result.weightedAdjustment).toBe(0.15);
  });

  it("does not apply a demand spike at the threshold boundary", () => {
    const context = createPricingContext({
      recentBookingsInLastHour: 10,
    });

    const result = evaluateDemandRule(context, 1);

    expect(result.adjustment).toBe(0);
    expect(result.applied).toBe(false);
    expect(result.reason).toContain("below the high-demand threshold");
    expect(result.weightedAdjustment).toBe(0);
  });
});
