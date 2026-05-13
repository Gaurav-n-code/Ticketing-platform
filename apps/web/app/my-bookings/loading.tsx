import { AppShell } from "../../components/app-shell";
import { LoadingStack } from "../../components/loading-stack";

/**
 * Route-level loading boundary for booking history.
 */
export default function MyBookingsLoading() {
  return (
    <AppShell>
      <LoadingStack
        title="Loading booking history"
        description="Fetching booking records and route filter state."
      />
    </AppShell>
  );
}
