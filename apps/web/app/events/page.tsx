import { AppShell } from "../../components/app-shell";
import { EmptyState } from "../../components/empty-state";
import { EventListCard } from "../../components/events/event-list-card";
import { PageHeader } from "../../components/page-header";
import { getEvents } from "../../lib/api/events";
import {
  createEmptyPaginatedResponse,
  getApiErrorMessage,
} from "../../lib/page-data";
import type { EventListItem } from "../../lib/api/types";

export const dynamic = "force-dynamic";

/**
 * Upcoming events index route.
 * Rendered as a Server Component so listing data stays close to the fetch layer.
 */
export default async function EventsPage() {
  let response = createEmptyPaginatedResponse<EventListItem>();
  let loadError: string | null = null;

  try {
    response = await getEvents();
  } catch (error: unknown) {
    loadError = getApiErrorMessage(error, {
      fallbackMessage: "Upcoming events are temporarily unavailable.",
    });
  }

  return (
    <AppShell>
      <PageHeader
        eyebrow="Events"
        title="Find upcoming experiences before prices move."
        description="Browse live event inventory with dynamic pricing, current availability, and direct links into the booking flow."
      />

      {loadError ? (
        <EmptyState
          title="Unable to load events right now"
          description={loadError}
        />
      ) : response.data.length === 0 ? (
        <EmptyState
          title="No upcoming events yet"
          description="Once events are seeded or created through the API, they will appear here automatically."
        />
      ) : (
        <section className="grid gap-5 lg:gap-6">
          <div className="flex flex-col gap-3 rounded-[24px] border border-[var(--surface-border)] bg-[var(--surface)] px-5 py-4 shadow-[0_18px_60px_rgba(26,31,22,0.05)] sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div>
              <p className="text-sm font-medium uppercase tracking-[0.22em] text-[var(--accent)]">
                Live inventory
              </p>
              <p className="mt-1 text-sm text-black/65">
                Showing {response.data.length} of {response.pagination.totalItems} upcoming events.
              </p>
            </div>

            <div className="text-sm text-black/60 sm:text-right">
              Page {response.pagination.page}
              {response.pagination.totalPages > 0
                ? ` of ${response.pagination.totalPages}`
                : ""}
            </div>
          </div>

          <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {response.data.map((event) => (
              <EventListCard key={event.id} event={event} />
            ))}
          </section>
        </section>
      )}
    </AppShell>
  );
}
