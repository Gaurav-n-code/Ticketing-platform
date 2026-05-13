"use client";

import { RouteErrorView } from "../../../components/route-error-view";

/**
 * Route-level error boundary for the booking confirmation experience.
 */
export default function BookingSuccessError({
  reset,
}: Readonly<{
  error: Error & { digest?: string };
  reset: () => void;
}>) {
  return (
    <RouteErrorView
      title="Booking confirmation is unavailable"
      description="We could not load the latest booking confirmation details right now. Try again in a moment."
      reset={reset}
    />
  );
}
