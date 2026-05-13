"use client";

import { RouteErrorView } from "../../../components/route-error-view";

/**
 * Route-level error boundary for the event detail page.
 */
export default function EventDetailError({
  error,
  reset,
}: Readonly<{
  error: Error & { digest?: string };
  reset: () => void;
}>) {
  return (
    <RouteErrorView
      title="Unable to load event detail"
      description={
        error.message ||
        "The event details could not be loaded right now. Please try again."
      }
      reset={reset}
    />
  );
}
