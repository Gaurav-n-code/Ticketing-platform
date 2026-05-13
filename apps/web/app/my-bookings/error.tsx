"use client";

import { RouteErrorView } from "../../components/route-error-view";

/**
 * Route-level error boundary for booking history.
 */
export default function MyBookingsError({
  error,
  reset,
}: Readonly<{
  error: Error & { digest?: string };
  reset: () => void;
}>) {
  return (
    <RouteErrorView
      title="Unable to load booking history"
      description={error.message}
      reset={reset}
    />
  );
}
