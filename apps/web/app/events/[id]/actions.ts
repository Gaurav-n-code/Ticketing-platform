"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { latestBookingIdCookieName } from "../../bookings/success/cookie";
import { ApiError } from "../../../lib/api/client";
import { bookingHistoryEmailCookieName } from "../../my-bookings/cookie";
import { createBooking } from "../../../lib/api/bookings";

const bookingActionSchema = z.object({
  eventId: z.string().uuid("Event id must be a valid UUID."),
  quantity: z
    .coerce
    .number()
    .int()
    .positive()
    .max(10, "A maximum of 10 tickets can be booked at once."),
  userEmail: z.string().trim().email("Enter a valid email address."),
});

export type BookingActionState = Readonly<{
  error: string | null;
}>;

function getBookingErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 404) {
      return "This event is no longer available.";
    }

    if (error.status === 409) {
      return error.message;
    }

    return error.message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Booking failed. Please try again.";
}

/**
 * Server Action scaffold for booking intent submissions.
 * The form is intentionally minimal, but the route and API integration are real.
 */
export async function submitBookingAction(
  _previousState: BookingActionState,
  formData: FormData,
): Promise<BookingActionState> {
  const parsed = bookingActionSchema.safeParse({
    eventId: formData.get("eventId"),
    quantity: formData.get("quantity"),
    userEmail: formData.get("userEmail"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Booking request is invalid.",
    };
  }

  let bookingId: string;

  try {
    const response = await createBooking(parsed.data);
    bookingId = response.data.booking.id;
    const cookieStore = await cookies();
    cookieStore.set(
      bookingHistoryEmailCookieName,
      response.data.booking.userEmail.toLowerCase(),
      {
        httpOnly: true,
        maxAge: 60 * 60 * 24 * 30,
        path: "/",
        sameSite: "lax",
      },
    );
    cookieStore.set(latestBookingIdCookieName, response.data.booking.id, {
      httpOnly: true,
      maxAge: 60 * 60 * 24 * 7,
      path: "/",
      sameSite: "lax",
    });
  } catch (error: unknown) {
    return {
      error: getBookingErrorMessage(error),
    };
  }

  const successParams = new URLSearchParams({
    bookingId,
  });

  redirect(`/bookings/success?${successParams.toString()}`);
}
