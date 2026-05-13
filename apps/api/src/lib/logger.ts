import pino, { type Logger } from "pino";
import { env } from "../config/env.js";

/**
 * Shared logger instance for the API.
 * A structured logger now gives us a stable interface before business logs arrive later.
 */
export const logger: Logger = pino({
  level: env.NODE_ENV === "production" ? "info" : "debug",
  base: {
    service: "ticketing-api",
  },
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      "request.headers.authorization",
      "request.headers.cookie",
    ],
    remove: true,
  },
});
