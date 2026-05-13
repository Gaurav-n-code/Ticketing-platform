import type { RequestHandler } from "express";

/**
 * Standard 404 handler to keep unknown routes predictable.
 */
export const notFoundHandler: RequestHandler = (request, response): void => {
  response.status(404).json({
    error: "Route not found",
    path: request.originalUrl,
  });
};
