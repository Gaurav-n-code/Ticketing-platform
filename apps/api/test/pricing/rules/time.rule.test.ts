import { describe, expect, it } from "vitest";
import { evaluateTimeRule } from "../../../src/pricing/rules/time.rule.js";
import { createPricingContext, FIXED_NOW } from "../pricing.fixtures.js";

describe("evaluateTimeRule", () => {
  it("returns no adjustment when the event is more than 7 days away", () => {
    const context = createPricingContext({
      eventDate: new Date("2026-06-15T18:00:00.000Z"),
      now: new Date(FIXED_NOW.getTime()),
    });

    const result = evaluateTimeRule(context, 1);

    expect(result.adjustment).toBe(0);
    expect(result.applied).toBe(false);
    expect(result.reason).toContain("more than 7 days away");
    expect(result.weightedAdjustment).toBe(0);
  });

  it("applies the within-seven-days adjustment", () => {
    const context = createPricingContext({
      eventDate: new Date("2026-05-05T12:00:00.000Z"),
      now: new Date(FIXED_NOW.getTime()),
    });

    const result = evaluateTimeRule(context, 1);

    expect(result.adjustment).toBe(0.2);
    expect(result.applied).toBe(true);
    expect(result.reason).toContain("within the next 7 days");
    expect(result.weightedAdjustment).toBe(0.2);
  });

  it("applies the tomorrow adjustment for events within 24 hours", () => {
    const context = createPricingContext({
      eventDate: new Date("2026-05-02T07:00:00.000Z"),
      now: new Date(FIXED_NOW.getTime()),
    });

    const result = evaluateTimeRule(context, 1);

    expect(result.adjustment).toBe(0.5);
    expect(result.applied).toBe(true);
    expect(result.reason).toContain("next 24 hours");
    expect(result.weightedAdjustment).toBe(0.5);
  });
});
