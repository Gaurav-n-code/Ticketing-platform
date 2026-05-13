import type {
  PricingBreakdown,
  PricingEngineInput,
  PricingResult,
  PricingRuleResult,
} from "./pricing.types.js";
import { evaluateDemandRule } from "./rules/demand.rule.js";
import { evaluateInventoryRule } from "./rules/inventory.rule.js";
import { evaluateTimeRule } from "./rules/time.rule.js";
import {
  assertValidWeights,
  clampPrice,
  createPricingRuleContext,
  roundAdjustment,
  roundCurrency,
} from "./pricing.utils.js";

function sumWeightedAdjustments(
  rules: ReadonlyArray<PricingRuleResult>,
): number {
  return roundAdjustment(
    rules.reduce((total, rule) => total + rule.adjustment * rule.weight, 0),
  );
}

function createPricingBreakdown(
  basePrice: number,
  floorPrice: number,
  ceilingPrice: number,
  rawCalculatedPrice: number,
  finalPrice: number,
  timeRule: PricingRuleResult,
  demandRule: PricingRuleResult,
  inventoryRule: PricingRuleResult,
  weightedAdjustment: number,
): PricingBreakdown {
  return {
    basePrice,
    boundedFinalPrice: finalPrice,
    ceilingPrice,
    finalMultiplier: roundAdjustment(1 + weightedAdjustment),
    floorPrice,
    rawCalculatedPrice,
    ruleAdjustments: {
      demand: demandRule,
      inventory: inventoryRule,
      time: timeRule,
    },
  };
}

export function calculatePrice(input: PricingEngineInput): PricingResult {
  assertValidWeights(input.weights);

  const context = createPricingRuleContext(input);

  const timeRule = evaluateTimeRule(context, input.weights.time);
  const demandRule = evaluateDemandRule(context, input.weights.demand);
  const inventoryRule = evaluateInventoryRule(context, input.weights.inventory);
  const rules = [timeRule, demandRule, inventoryRule] as const;

  const weightedAdjustment = sumWeightedAdjustments(rules);
  const rawCalculatedPrice = roundCurrency(
    context.basePrice * (1 + weightedAdjustment),
  );
  const finalPrice = roundCurrency(
    clampPrice(rawCalculatedPrice, context.floorPrice, context.ceilingPrice),
  );

  return {
    appliedRules: rules.filter((rule) => rule.applied).map((rule) => rule.name),
    basePrice: context.basePrice,
    breakdown: createPricingBreakdown(
      context.basePrice,
      context.floorPrice,
      context.ceilingPrice,
      rawCalculatedPrice,
      finalPrice,
      timeRule,
      demandRule,
      inventoryRule,
      weightedAdjustment,
    ),
    demandAdjustment: demandRule.adjustment,
    finalPrice,
    inventoryAdjustment: inventoryRule.adjustment,
    timeAdjustment: timeRule.adjustment,
    weightedAdjustment,
  };
}
