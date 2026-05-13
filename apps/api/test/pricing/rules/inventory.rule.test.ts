import { describe, expect, it } from "vitest";
import { evaluateInventoryRule } from "../../../src/pricing/rules/inventory.rule.js";
import { createPricingContext } from "../pricing.fixtures.js";

describe("evaluateInventoryRule", () => {
  it("applies a scarcity adjustment when fewer than 20% of tickets remain", () => {
    const context = createPricingContext({
      bookedTickets: 81,
      totalTickets: 100,
    });

    const result = evaluateInventoryRule(context, 1);

    expect(result.adjustment).toBe(0.25);
    expect(result.applied).toBe(true);
    expect(result.reason).toContain("below the scarcity threshold");
    expect(result.weightedAdjustment).toBe(0.25);
  });

  it("does not apply a scarcity adjustment when exactly 20% remain", () => {
    const context = createPricingContext({
      bookedTickets: 80,
      totalTickets: 100,
    });

    const result = evaluateInventoryRule(context, 1);

    expect(result.adjustment).toBe(0);
    expect(result.applied).toBe(false);
    expect(result.reason).toContain("above the scarcity threshold");
    expect(result.weightedAdjustment).toBe(0);
  });
});
