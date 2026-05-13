"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { bookingHistoryEmailCookieName } from "./cookie";

const bookingHistoryFilterSchema = z.object({
  eventId: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined))
    .pipe(z.string().uuid().optional()),
  userEmail: z.string().trim().email(),
});

export type BookingHistoryFilterState = Readonly<{
  error: string | null;
}>;

/**
 * Server Action scaffold for booking-history filtering.
 * It currently supports event-based filtering and can expand later without changing page routing.
 */
export async function filterBookingsAction(
  _previousState: BookingHistoryFilterState,
  formData: FormData,
): Promise<BookingHistoryFilterState> {
  const parsed = bookingHistoryFilterSchema.safeParse({
    eventId: formData.get("eventId"),
    userEmail: formData.get("userEmail"),
  });

  if (!parsed.success) {
    return {
      error: "Enter a valid email address and event identifier.",
    };
  }

  const { eventId, userEmail } = parsed.data;
  const cookieStore = await cookies();
  cookieStore.set(bookingHistoryEmailCookieName, userEmail.toLowerCase(), {
    httpOnly: true,
    maxAge: 60 * 60 * 24 * 30,
    path: "/",
    sameSite: "lax",
  });
  const searchParams = new URLSearchParams({
    userEmail,
  });

  if (eventId) {
    searchParams.set("eventId", eventId);
  }

  redirect(`/my-bookings?${searchParams.toString()}`);
}
