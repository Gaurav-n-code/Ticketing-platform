"use client";

import { useActionState, useState } from "react";
import {
  submitBookingAction,
  type BookingActionState,
} from "../../app/events/[id]/actions";
import { formatCurrency } from "../../lib/formatters";
import { SubmitButton } from "../forms/submit-button";

const initialBookingActionState: BookingActionState = {
  error: null,
};

/**
 * Minimal booking form scaffold for the event detail page.
 * The form intentionally stays simple while the route architecture matures.
 */
export function BookingIntentForm({
  eventId,
  finalPrice,
  remainingTickets,
}: Readonly<{
  eventId: string;
  finalPrice: number;
  remainingTickets: number;
}>) {
  const [state, action] = useActionState(
    submitBookingAction,
    initialBookingActionState,
  );
  const [quantity, setQuantity] = useState(1);
  const maxSelectableQuantity = Math.max(Math.min(remainingTickets, 10), 1);
  const isSoldOut = remainingTickets <= 0;
  const totalEstimate = finalPrice * quantity;

  const incrementQuantity = (): void => {
    setQuantity((current) => Math.min(current + 1, maxSelectableQuantity));
  };

  const decrementQuantity = (): void => {
    setQuantity((current) => Math.max(current - 1, 1));
  };

  return (
    <form action={action} className="grid gap-5">
      <input name="eventId" type="hidden" value={eventId} />

      <label className="grid gap-2.5 text-sm text-black/70">
        <span>Email</span>
        <input
          className="rounded-2xl border border-black/10 bg-white px-4 py-3 text-sm outline-none transition focus:border-[var(--accent)]"
          defaultValue=""
          disabled={isSoldOut}
          name="userEmail"
          placeholder="you@example.com"
          type="email"
        />
      </label>

      <label className="grid gap-2.5 text-sm text-black/70">
        <span>Quantity</span>
        <div className="flex items-center gap-3">
          <button
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-black/10 bg-white text-lg font-medium transition hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={isSoldOut || quantity <= 1}
            onClick={() => {
              decrementQuantity();
            }}
            type="button"
          >
            -
          </button>

          <input
            className="w-24 rounded-2xl border border-black/10 bg-white px-4 py-3 text-center text-sm outline-none transition focus:border-[var(--accent)] sm:w-28"
            disabled={isSoldOut}
            max={maxSelectableQuantity}
            min={1}
            name="quantity"
            onChange={(event) => {
              const nextValue = Number(event.target.value);

              if (!Number.isFinite(nextValue)) {
                return;
              }

              const boundedValue = Math.max(
                1,
                Math.min(Math.trunc(nextValue), maxSelectableQuantity),
              );
              setQuantity(boundedValue);
            }}
            type="number"
            value={quantity}
          />

          <button
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-black/10 bg-white text-lg font-medium transition hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={isSoldOut || quantity >= maxSelectableQuantity}
            onClick={() => {
              incrementQuantity();
            }}
            type="button"
          >
            +
          </button>
        </div>
      </label>

      <div className="rounded-[20px] border border-black/10 bg-black/[0.035] px-4 py-4 text-sm text-black/70">
        <div className="flex items-center justify-between gap-4">
          <span>Current ticket price</span>
          <span className="font-medium text-black">
            {formatCurrency(finalPrice)}
          </span>
        </div>
        <div className="mt-3 flex items-center justify-between gap-4">
          <span>Estimated total</span>
          <span className="font-medium text-black">
            {formatCurrency(totalEstimate)}
          </span>
        </div>
        <p className="mt-3 text-xs leading-5 text-black/50">
          Up to {Math.min(remainingTickets, maxSelectableQuantity)} tickets can be requested in one booking from this form.
        </p>
      </div>

      {state.error ? (
        <p className="rounded-2xl border border-red-900/10 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700">
          {state.error}
        </p>
      ) : null}

      {isSoldOut ? (
        <p className="rounded-2xl border border-black/10 bg-white/80 px-4 py-3 text-sm leading-6 text-black/65">
          This event is currently sold out. Keep this page open to catch inventory changes.
        </p>
      ) : (
        <SubmitButton
          idleLabel="Book tickets"
          pendingLabel="Submitting booking"
        />
      )}
    </form>
  );
}
