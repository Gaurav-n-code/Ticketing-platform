import { AppShell } from "../../components/app-shell";
import { LoadingStack } from "../../components/loading-stack";

/**
 * Route-level loading state for the event listing page.
 */
export default function EventsLoading() {
  return (
    <AppShell>
      <LoadingStack
        title="Loading upcoming events"
        description="Fetching event summaries and live pricing snapshots."
      />
    </AppShell>
  );
}
