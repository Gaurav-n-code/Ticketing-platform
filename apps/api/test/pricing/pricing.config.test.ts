import { describe, expect, it } from "vitest";
import type { ApiEnv } from "../../src/config/env.js";
import { getPricingWeightsFromEnv } from "../../src/pricing/pricing.config.js";

function createApiEnv(overrides: Partial<ApiEnv> = {}): ApiEnv {
  return {
    API_HOST: "0.0.0.0",
    API_PORT: 4000,
    DATABASE_URL: "http://example.com/database",
    EVENTS_WRITE_API_KEY: "local-events-api-key",
    NODE_ENV: "test",
    PRICING_DEMAND_WEIGHT: 1,
    PRICING_INVENTORY_WEIGHT: 1,
    PRICING_TIME_WEIGHT: 1,
    SEED_API_KEY: "local-seed-api-key",
    WEB_APP_ORIGIN: "http://localhost:3000",
    ...overrides,
  };
}

describe("getPricingWeightsFromEnv", () => {
  it("returns explicit pricing weights from env", () => {
    const env = createApiEnv({
      PRICING_DEMAND_WEIGHT: 1.5,
      PRICING_INVENTORY_WEIGHT: 0.75,
      PRICING_TIME_WEIGHT: 0.5,
    });

    expect(getPricingWeightsFromEnv(env)).toEqual({
      demand: 1.5,
      inventory: 0.75,
      time: 0.5,
    });
  });
});
