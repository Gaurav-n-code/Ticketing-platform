import { defineConfig } from "vitest/config";

/**
 * Vitest config for API integration tests.
 * We keep tests outside `src` so production builds stay focused on runtime code.
 */
export default defineConfig({
  test: {
    coverage: {
      all: true,
      exclude: ["src/pricing/pricing.types.ts"],
      include: ["src/pricing/**/*.ts"],
      provider: "v8",
      reporter: ["text", "html"],
      thresholds: {
        branches: 70,
        functions: 70,
        lines: 70,
        statements: 70,
      },
    },
    environment: "node",
    include: ["test/**/*.test.ts"],
    setupFiles: ["./test/setup/env.ts"],
  },
});
