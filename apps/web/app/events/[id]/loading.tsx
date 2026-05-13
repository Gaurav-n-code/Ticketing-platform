import { AppShell } from "../../../components/app-shell";
import { LoadingStack } from "../../../components/loading-stack";

/**
 * Route-level loading state for the event detail page.
 */
export default function EventDetailLoading() {
  return (
    <AppShell>
      <LoadingStack
        title="Loading event detail"
        description="Refreshing live pricing, inventory, and booking availability."
      />
    </AppShell>
  );
}
