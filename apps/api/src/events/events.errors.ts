export const EVENT_ERROR_CODES = {
  dataIntegrity: "EVENT_DATA_INTEGRITY_ERROR",
  invalidEventDate: "EVENT_INVALID_EVENT_DATE",
  notFound: "EVENT_NOT_FOUND",
} as const;

export type EventErrorCode =
  (typeof EVENT_ERROR_CODES)[keyof typeof EVENT_ERROR_CODES];

type EventErrorContext = Readonly<Record<string, string | number>>;

export class EventServiceError extends Error {
  public readonly code: EventErrorCode;
  public readonly details: EventErrorContext | undefined;
  public readonly statusCode: number;

  constructor(
    code: EventErrorCode,
    message: string,
    statusCode: number,
    details?: EventErrorContext,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "EventServiceError";
    this.code = code;
    this.details = details;
    this.statusCode = statusCode;
  }
}

export class EventNotFoundError extends EventServiceError {
  constructor(eventId: string) {
    super(EVENT_ERROR_CODES.notFound, "Event not found.", 404, { eventId });
  }
}

export class EventInvalidEventDateError extends EventServiceError {
  constructor(eventDate: Date) {
    super(
      EVENT_ERROR_CODES.invalidEventDate,
      "Event date must be in the future.",
      400,
      { eventDate: eventDate.toISOString() },
    );
  }
}

export class EventDataIntegrityError extends EventServiceError {
  constructor(message: string, details?: EventErrorContext) {
    super(EVENT_ERROR_CODES.dataIntegrity, message, 500, details);
  }
}

export function isEventServiceError(error: unknown): error is EventServiceError {
  return error instanceof EventServiceError;
}
