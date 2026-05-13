import { AppShell } from "../../../components/app-shell";
import { LoadingStack } from "../../../components/loading-stack";

/**
 * Loading state for the booking success route.
 */
export default function BookingSuccessLoading() {
  return (
    <AppShell>
      <LoadingStack
        title="Loading confirmation"
        description="Preparing booking confirmation details."
      />
    </AppShell>
  );
}
