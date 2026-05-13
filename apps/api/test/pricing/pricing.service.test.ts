import { afterEach, describe, expect, it, vi } from "vitest";
import type {
  PricingResult,
  PricingRuleName,
  PricingRuleResult,
} from "../../src/pricing/pricing.types.js";
import { calculatePrice } from "../../src/pricing/pricing.service.js";
import {
  createPricingInput,
  DEFAULT_WEIGHTS,
  FIXED_NOW,
} from "./pricing.fixtures.js";

function createMockedRuleResult(
  name: PricingRuleName,
  adjustment: number,
  weight: number,
): PricingRuleResult {
  const weightedAdjustment = Number(
    Math.round((adjustment * weight + Number.EPSILON) * 1_000_000) / 1_000_000,
  );

  return {
    adjustment,
    applied: weightedAdjustment > 0,
    name,
    reason: "Mocked rule result.",
    weight,
    weightedAdjustment,
  };
}

async function importPricingServiceWithMocks(
  ruleAdjustments: Readonly<{
    demand: number;
    inventory: number;
    time: number;
  }>,
) {
  vi.resetModules();

  vi.doMock("../../src/pricing/rules/time.rule.js", () => ({
    evaluateTimeRule: vi.fn((context, weight: number) =>
      createMockedRuleResult("time", ruleAdjustments.time, weight),
    ),
  }));
  vi.doMock("../../src/pricing/rules/demand.rule.js", () => ({
    evaluateDemandRule: vi.fn((context, weight: number) =>
      createMockedRuleResult("demand", ruleAdjustments.demand, weight),
    ),
  }));
  vi.doMock("../../src/pricing/rules/inventory.rule.js", () => ({
    evaluateInventoryRule: vi.fn((context, weight: number) =>
      createMockedRuleResult("inventory", ruleAdjustments.inventory, weight),
    ),
  }));

  return import("../../src/pricing/pricing.service.js");
}

afterEach(() => {
  vi.doUnmock("../../src/pricing/rules/time.rule.js");
  vi.doUnmock("../../src/pricing/rules/demand.rule.js");
  vi.doUnmock("../../src/pricing/rules/inventory.rule.js");
  vi.resetModules();
  vi.restoreAllMocks();
});

describe("calculatePrice", () => {
  it("combines time, demand, and inventory rules deterministically", () => {
    const result = calculatePrice(
      createPricingInput({
        bookedTickets: 81,
        eventDate: new Date("2026-05-05T12:00:00.000Z"),
        now: new Date(FIXED_NOW.getTime()),
        recentBookingsInLastHour: 11,
        totalTickets: 100,
        weights: DEFAULT_WEIGHTS,
      }),
    );

    expect(result).toMatchObject<PricingResult>({
      appliedRules: ["time", "demand", "inventory"],
      basePrice: 100,
      demandAdjustment: 0.15,
      finalPrice: 160,
      inventoryAdjustment: 0.25,
      timeAdjustment: 0.2,
      weightedAdjustment: 0.6,
    });
    expect(result.breakdown.finalMultiplier).toBe(1.6);
    expect(result.breakdown.rawCalculatedPrice).toBe(160);
    expect(result.breakdown.boundedFinalPrice).toBe(160);
  });

  it("applies configurable weights to the combined pricing formula", () => {
    const result = calculatePrice(
      createPricingInput({
        bookedTickets: 81,
        eventDate: new Date("2026-05-02T06:00:00.000Z"),
        now: new Date(FIXED_NOW.getTime()),
        recentBookingsInLastHour: 11,
        totalTickets: 100,
        weights: {
          demand: 0.5,
          inventory: 0.4,
          time: 0.5,
        },
      }),
    );

    expect(result.weightedAdjustment).toBe(0.425);
    expect(result.finalPrice).toBe(142.5);
    expect(result.breakdown.finalMultiplier).toBe(1.425);
  });

  it("clamps the final price to the floor price when mocked rules drive it too low", async () => {
    const { calculatePrice: mockedCalculatePrice } =
      await importPricingServiceWithMocks({
        demand: -0.1,
        inventory: -0.05,
        time: -0.35,
      });

    const result = mockedCalculatePrice(
      createPricingInput({
        basePrice: 100,
        ceilingPrice: 160,
        floorPrice: 80,
        weights: DEFAULT_WEIGHTS,
      }),
    );

    expect(result.breakdown.rawCalculatedPrice).toBe(50);
    expect(result.finalPrice).toBe(80);
    expect(result.breakdown.boundedFinalPrice).toBe(80);
  });

  it("clamps the final price to the ceiling price when mocked rules drive it too high", async () => {
    const { calculatePrice: mockedCalculatePrice } =
      await importPricingServiceWithMocks({
        demand: 0.4,
        inventory: 0.3,
        time: 0.5,
      });

    const result = mockedCalculatePrice(
      createPricingInput({
        basePrice: 100,
        ceilingPrice: 120,
        floorPrice: 80,
        weights: DEFAULT_WEIGHTS,
      }),
    );

    expect(result.breakdown.rawCalculatedPrice).toBe(220);
    expect(result.finalPrice).toBe(120);
    expect(result.breakdown.boundedFinalPrice).toBe(120);
  });
});
