"use client";

import { RouteErrorView } from "../components/route-error-view";

/**
 * Global runtime error boundary for the Next.js app.
 */
export default function RootError({
  error,
  reset,
}: Readonly<{
  error: Error & { digest?: string };
  reset: () => void;
}>) {
  return (
    <RouteErrorView
      title="Frontend boundary caught an error."
      description={error.message}
      reset={reset}
    />
  );
}
