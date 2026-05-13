import { z } from "zod";
import type {
  BookingsPaginationInput,
} from "./bookings.types.js";
import type { BookingServiceInput } from "./booking.types.js";

const paginationQuerySchema = z.object({
  bookingId: z.string().uuid("bookingId must be a valid UUID.").optional(),
  eventId: z.string().uuid("eventId must be a valid UUID.").optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(20),
  userEmail: z
    .string()
    .trim()
    .email("userEmail must be a valid email address.")
    .transform((value) => value.toLowerCase())
    .optional(),
});

const createBookingBodySchema = z.object({
  eventId: z.string().uuid("eventId must be a valid UUID."),
  quantity: z.coerce.number().int().positive(),
  userEmail: z.string().trim().email("userEmail must be a valid email address."),
});

export function parseCreateBookingBody(body: unknown): BookingServiceInput {
  return createBookingBodySchema.parse(body);
}

export function parseListBookingsQuery(
  query: unknown,
): BookingsPaginationInput {
  return paginationQuerySchema.parse(query);
}
