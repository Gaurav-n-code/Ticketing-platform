import globals from "globals";
import { config as baseConfig } from "./base.js";

/**
 * Shared ESLint config for Node.js runtimes such as Express services and scripts.
 *
 * @type {import("eslint").Linter.Config[]}
 */
export const nodeConfig = [
  ...baseConfig,
  {
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
  },
];
