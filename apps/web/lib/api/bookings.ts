import { requestApi } from "./client";
import type {
  ApiItemResponse,
  ApiPaginatedResponse,
  BookingConfirmation,
  BookingHistoryItem,
  CreateBookingInput,
} from "./types";

type GetBookingsInput = Readonly<{
  bookingId?: string | undefined;
  eventId?: string | undefined;
  page?: number;
  pageSize?: number;
  userEmail?: string | undefined;
}>;

/**
 * Booking API helpers used by server actions and route pages.
 */
export async function createBooking(
  input: CreateBookingInput,
): Promise<ApiItemResponse<BookingConfirmation>> {
  return requestApi<ApiItemResponse<BookingConfirmation>>("/api/bookings", {
    body: JSON.stringify(input),
    method: "POST",
  });
}

export async function getBookings(
  input: GetBookingsInput,
): Promise<ApiPaginatedResponse<BookingHistoryItem>> {
  const searchParams = new URLSearchParams({
    page: String(input.page ?? 1),
    pageSize: String(input.pageSize ?? 20),
  });

  if (input.userEmail) {
    searchParams.set("userEmail", input.userEmail);
  }

  if (input.eventId) {
    searchParams.set("eventId", input.eventId);
  }

  if (input.bookingId) {
    searchParams.set("bookingId", input.bookingId);
  }

  return requestApi<ApiPaginatedResponse<BookingHistoryItem>>(
    `/api/bookings?${searchParams.toString()}`,
  );
}

export async function getBookingById(
  bookingId: string,
): Promise<BookingHistoryItem | null> {
  const response = await getBookings({
    bookingId,
    page: 1,
    pageSize: 1,
  });

  return response.data[0] ?? null;
}
