export const BOOKING_ERROR_CODES = {
  dataIntegrity: "BOOKING_DATA_INTEGRITY_ERROR",
  eventAlreadyStarted: "BOOKING_EVENT_ALREADY_STARTED",
  eventNotFound: "BOOKING_EVENT_NOT_FOUND",
  insufficientInventory: "BOOKING_INSUFFICIENT_INVENTORY",
  invalidQuantity: "BOOKING_INVALID_QUANTITY",
  invalidUserEmail: "BOOKING_INVALID_USER_EMAIL",
  transactionFailed: "BOOKING_TRANSACTION_FAILED",
} as const;

export type BookingErrorCode =
  (typeof BOOKING_ERROR_CODES)[keyof typeof BOOKING_ERROR_CODES];

type BookingErrorContext = Readonly<Record<string, string | number>>;

export class BookingServiceError extends Error {
  public readonly code: BookingErrorCode;
  public readonly details: BookingErrorContext | undefined;
  public readonly statusCode: number;

  constructor(
    code: BookingErrorCode,
    message: string,
    statusCode: number,
    details?: BookingErrorContext,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "BookingServiceError";
    this.code = code;
    this.details = details;
    this.statusCode = statusCode;
  }
}

export class BookingEventNotFoundError extends BookingServiceError {
  constructor(eventId: string) {
    super(
      BOOKING_ERROR_CODES.eventNotFound,
      "Event not found.",
      404,
      { eventId },
    );
  }
}

export class BookingInvalidQuantityError extends BookingServiceError {
  constructor(quantity: number) {
    super(
      BOOKING_ERROR_CODES.invalidQuantity,
      "Booking quantity must be a positive integer.",
      400,
      { quantity },
    );
  }
}

export class BookingInvalidUserEmailError extends BookingServiceError {
  constructor(userEmail: string) {
    super(
      BOOKING_ERROR_CODES.invalidUserEmail,
      "User email must be a valid email address.",
      400,
      { userEmail },
    );
  }
}

export class BookingInsufficientInventoryError extends BookingServiceError {
  constructor(
    requestedQuantity: number,
    remainingTickets: number,
    eventId: string,
  ) {
    super(
      BOOKING_ERROR_CODES.insufficientInventory,
      "Not enough tickets remain to complete this booking.",
      409,
      {
        eventId,
        remainingTickets,
        requestedQuantity,
      },
    );
  }
}

export class BookingEventAlreadyStartedError extends BookingServiceError {
  constructor(eventId: string, eventDate: Date) {
    super(
      BOOKING_ERROR_CODES.eventAlreadyStarted,
      "Bookings are closed because the event has already started.",
      409,
      {
        eventDate: eventDate.toISOString(),
        eventId,
      },
    );
  }
}

export class BookingTransactionError extends BookingServiceError {
  constructor(message: string, options?: ErrorOptions) {
    super(
      BOOKING_ERROR_CODES.transactionFailed,
      message,
      500,
      undefined,
      options,
    );
  }
}

export class BookingDataIntegrityError extends BookingServiceError {
  constructor(message: string, details?: BookingErrorContext) {
    super(
      BOOKING_ERROR_CODES.dataIntegrity,
      message,
      500,
      details,
    );
  }
}

export function isBookingServiceError(
  error: unknown,
): error is BookingServiceError {
  return error instanceof BookingServiceError;
}
