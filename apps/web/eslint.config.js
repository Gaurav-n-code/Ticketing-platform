import { nextJsConfig } from "@repo/eslint-config/next-js";

/** Shared lint rules for the Next.js frontend application. */
export default [
  ...nextJsConfig,
  {
    ignores: ["next-env.d.ts"],
  },
  {
    rules: {
      "turbo/no-undeclared-env-vars": [
        "warn",
        {
          allowList: ["^INTERNAL_API_URL$"],
        },
      ],
    },
  },
];
