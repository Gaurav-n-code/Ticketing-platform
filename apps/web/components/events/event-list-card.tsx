import { Card } from "@repo/ui";
import Link from "next/link";
import { formatCurrency, formatDateTime } from "../../lib/formatters";
import type { EventListItem } from "../../lib/api/types";

function getAvailabilityLabel(remainingTickets: number): string {
  if (remainingTickets === 0) {
    return "Sold out";
  }

  if (remainingTickets <= 25) {
    return "Almost gone";
  }

  return "Available now";
}

export function EventListCard({
  event,
}: Readonly<{
  event: EventListItem;
}>) {
  return (
    <Card
      title={event.name}
      description={`${event.venue} • ${formatDateTime(event.eventDate)}`}
    >
      <div className="grid gap-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-[20px] border border-black/8 bg-[rgba(142,75,44,0.08)] px-4 py-4">
            <p className="text-xs font-medium uppercase tracking-[0.22em] text-black/45">
              Current Price
            </p>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-[var(--accent-strong)]">
              {formatCurrency(event.currentPrice)}
            </p>
          </div>

          <div className="rounded-[20px] border border-black/8 bg-black/[0.035] px-4 py-4">
            <p className="text-xs font-medium uppercase tracking-[0.22em] text-black/45">
              Remaining Tickets
            </p>
            <p className="mt-2 text-2xl font-semibold tracking-tight">
              {event.remainingTickets}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <span className="inline-flex w-fit rounded-full border border-black/10 bg-white/85 px-3 py-1 text-xs font-medium uppercase tracking-[0.18em] text-black/55">
            {getAvailabilityLabel(event.remainingTickets)}
          </span>

          <Link
            href={`/events/${event.id}`}
            className="inline-flex min-h-10 items-center justify-center rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white transition hover:bg-[var(--accent-strong)]"
          >
            View details
          </Link>
        </div>
      </div>
    </Card>
  );
}
