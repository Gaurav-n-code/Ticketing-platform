"use client";

import { useActionState } from "react";
import {
  filterBookingsAction,
  type BookingHistoryFilterState,
} from "../../app/my-bookings/actions";
import { SubmitButton } from "../forms/submit-button";

const initialBookingHistoryFilterState: BookingHistoryFilterState = {
  error: null,
};

/**
 * Minimal history filter form powered by a Server Action redirect.
 */
export function BookingHistoryFilterForm({
  defaultEventId,
  defaultUserEmail,
}: Readonly<{
  defaultEventId: string;
  defaultUserEmail: string;
}>) {
  const [state, action] = useActionState(
    filterBookingsAction,
    initialBookingHistoryFilterState,
  );

  return (
    <form action={action} className="grid gap-5">
      <label className="grid gap-2.5 text-sm text-black/70">
        <span>Email</span>
        <input
          className="rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm outline-none transition focus:border-[var(--accent)]"
          defaultValue={defaultUserEmail}
          name="userEmail"
          placeholder="you@example.com"
          type="email"
        />
      </label>

      <label className="grid gap-2.5 text-sm text-black/70">
        <span>Event id</span>
        <input
          className="rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm outline-none transition focus:border-[var(--accent)]"
          defaultValue={defaultEventId}
          name="eventId"
          placeholder="Optional UUID filter"
          type="text"
        />
      </label>

      {state.error ? (
        <p className="rounded-2xl border border-red-900/10 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700">
          {state.error}
        </p>
      ) : null}

      <SubmitButton idleLabel="Apply Filter" pendingLabel="Filtering" />
    </form>
  );
}
