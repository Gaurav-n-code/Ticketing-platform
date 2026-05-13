import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { isBookingServiceError } from "../bookings/booking.errors.js";
import { env } from "../config/env.js";
import { isEventServiceError } from "../events/events.errors.js";
import { isAdminAuthError } from "../lib/admin-auth.js";
import { logger } from "../lib/logger.js";

/**
 * Centralized error boundary for the Express app.
 * Domain-specific error mapping can grow here later without touching route handlers.
 */
export const errorHandler: ErrorRequestHandler = (
  error: unknown,
  _request,
  response,
  next,
): void => {
  if (response.headersSent) {
    next(error);
    return;
  }

  if (isBookingServiceError(error)) {
    logger.warn(
      {
        code: error.code,
        details: error.details,
        err: error,
      },
      "Booking service error",
    );

    response.status(error.statusCode).json({
      code: error.code,
      details: error.details,
      error: error.message,
    });
    return;
  }

  if (isAdminAuthError(error)) {
    logger.warn(
      {
        code: error.code,
        err: error,
      },
      "Admin authentication error",
    );

    response.status(error.statusCode).json({
      code: error.code,
      error: error.message,
    });
    return;
  }

  if (isEventServiceError(error)) {
    logger.warn(
      {
        code: error.code,
        details: error.details,
        err: error,
      },
      "Event service error",
    );

    response.status(error.statusCode).json({
      code: error.code,
      details: error.details,
      error: error.message,
    });
    return;
  }

  if (error instanceof ZodError) {
    logger.warn(
      {
        issues: error.issues,
      },
      "Request validation failed",
    );

    response.status(400).json({
      error: "Validation failed",
      issues: error.issues.map((issue) => ({
        code: issue.code,
        message: issue.message,
        path: issue.path.join("."),
      })),
    });
    return;
  }

  logger.error({ err: error }, "Unhandled API error");

  response.status(500).json({
    error: "Internal server error",
    message:
      env.NODE_ENV === "production"
        ? undefined
        : error instanceof Error
          ? error.message
          : "Unknown error",
  });
};
