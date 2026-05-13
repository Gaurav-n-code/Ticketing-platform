import type { NextFunction, Request, RequestHandler, Response } from "express";
import {
  parseCreateBookingBody,
  parseListBookingsQuery,
} from "./bookings.schemas.js";
import type {
  ApiItemResponse,
  ApiPaginatedResponse,
  BookingConfirmationResponse,
  BookingHistoryItem,
  BookingsApiService,
} from "./bookings.types.js";

type BookingsControllerDependencies = Readonly<{
  service: BookingsApiService;
}>;

function sendItemResponse<T>(
  response: Response<ApiItemResponse<T>>,
  statusCode: number,
  data: T,
): void {
  response.status(statusCode).json({ data });
}

export function createBookingsController(
  dependencies: BookingsControllerDependencies,
): Readonly<{
  createBooking: RequestHandler;
  listBookings: RequestHandler;
}> {
  const createBooking: RequestHandler = (
    request: Request,
    response: Response<ApiItemResponse<BookingConfirmationResponse>>,
    next: NextFunction,
  ): void => {
    void dependencies.service
      .createBooking(parseCreateBookingBody(request.body))
      .then((booking) => {
        sendItemResponse(response, 201, booking);
      })
      .catch(next);
  };

  const listBookings: RequestHandler = (
    request: Request,
    response: Response<ApiPaginatedResponse<BookingHistoryItem>>,
    next: NextFunction,
  ): void => {
    void dependencies.service
      .listBookings(parseListBookingsQuery(request.query))
      .then((result) => {
        response.status(200).json(result);
      })
      .catch(next);
  };

  return {
    createBooking,
    listBookings,
  };
}
