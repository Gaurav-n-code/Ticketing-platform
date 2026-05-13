import { AppShell } from "../components/app-shell";
import { LoadingStack } from "../components/loading-stack";

/**
 * Global loading boundary for the App Router shell.
 */
export default function RootLoading() {
  return (
    <AppShell>
      <LoadingStack
        title="Preparing ticketing workspace"
        description="Loading route data and shared frontend dependencies."
      />
    </AppShell>
  );
}
