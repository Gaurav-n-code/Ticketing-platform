"use client";

import { RouteErrorView } from "../../components/route-error-view";

/**
 * Route-level error boundary for the event listing page.
 */
export default function EventsError({
  error,
  reset,
}: Readonly<{
  error: Error & { digest?: string };
  reset: () => void;
}>) {
  return (
    <RouteErrorView
      title="Unable to load events"
      description={error.message}
      reset={reset}
    />
  );
}
