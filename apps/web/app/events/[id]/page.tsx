import { notFound } from "next/navigation";
import { z } from "zod";
import { Card } from "@repo/ui";
import { AppShell } from "../../../components/app-shell";
import { BookingIntentForm } from "../../../components/bookings/booking-intent-form";
import { EventLiveRefresh } from "../../../components/events/event-live-refresh";
import { PageHeader } from "../../../components/page-header";
import {
  formatCurrency,
  formatDateTime,
  formatPercentage,
} from "../../../lib/formatters";
import { getEventById } from "../../../lib/api/events";

export const dynamic = "force-dynamic";

const eventIdParamsSchema = z.object({
  id: z.string().uuid(),
});

function getAdjustmentTone(value: number): string {
  if (value > 0) {
    return "text-[var(--accent-strong)]";
  }

  if (value < 0) {
    return "text-emerald-700";
  }

  return "text-black/70";
}

/**
 * Dynamic event detail route.
 * The page is server-rendered and wires a minimal server-action booking form.
 */
export default async function EventDetailPage({
  params,
}: Readonly<{
  params: Promise<{ id: string }>;
}>) {
  const parsedParams = eventIdParamsSchema.safeParse(await params);

  if (!parsedParams.success) {
    notFound();
  }

  const event = await getEventById(parsedParams.data.id);

  if (event === null) {
    notFound();
  }

  return (
    <AppShell>
      <PageHeader
        eyebrow="Event Detail"
        title={event.data.name}
        description={`${event.data.venue} • ${formatDateTime(event.data.eventDate)}`}
      />

      <section className="rounded-[24px] border border-[var(--surface-border)] bg-[var(--surface)] px-5 py-4 shadow-[0_18px_60px_rgba(26,31,22,0.05)] sm:px-6">
        <EventLiveRefresh />
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <Card
          title="Base Price"
          description={formatCurrency(event.data.pricing.basePrice)}
        />
        <Card
          title="Time Adjustment"
          description={formatPercentage(event.data.pricing.timeAdjustment)}
        />
        <Card
          title="Demand Adjustment"
          description={formatPercentage(event.data.pricing.demandAdjustment)}
        />
        <Card
          title="Inventory Adjustment"
          description={formatPercentage(event.data.pricing.inventoryAdjustment)}
        />
        <Card
          title="Final Price"
          description={formatCurrency(event.data.pricing.finalPrice)}
        />
      </section>

      <section className="grid gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(320px,0.95fr)] lg:gap-6">
        <div className="grid gap-4 lg:gap-5">
          <Card title="Event Overview" description={event.data.description}>
            <div className="grid gap-x-6 gap-y-3 text-sm leading-6 text-black/70 sm:grid-cols-2">
              <span>Venue: {event.data.venue}</span>
              <span>Date: {formatDateTime(event.data.eventDate)}</span>
              <span>Total tickets: {event.data.totalTickets}</span>
              <span>Booked tickets: {event.data.bookedTickets}</span>
              <span>Remaining tickets: {event.data.remainingTickets}</span>
              <span>Updated: {formatDateTime(event.data.updatedAt)}</span>
            </div>
          </Card>

          <Card
            title="Pricing Breakdown"
            description="These live adjustments come from the backend pricing engine and update as demand and inventory change."
          >
            <div className="grid gap-4">
              <div className="grid gap-3 md:grid-cols-3">
                <div className="rounded-[20px] border border-black/8 bg-black/[0.035] px-4 py-4">
                  <p className="text-xs font-medium uppercase tracking-[0.18em] text-black/45">
                    Base Price
                  </p>
                  <p className="mt-2 text-xl font-semibold tracking-tight">
                    {formatCurrency(event.data.pricing.basePrice)}
                  </p>
                </div>
                <div className="rounded-[20px] border border-black/8 bg-black/[0.035] px-4 py-4">
                  <p className="text-xs font-medium uppercase tracking-[0.18em] text-black/45">
                    Weighted Adjustment
                  </p>
                  <p
                    className={`mt-2 text-xl font-semibold tracking-tight ${getAdjustmentTone(
                      event.data.pricing.weightedAdjustment,
                    )}`}
                  >
                    {formatPercentage(event.data.pricing.weightedAdjustment)}
                  </p>
                </div>
                <div className="rounded-[20px] border border-black/8 bg-[rgba(142,75,44,0.08)] px-4 py-4">
                  <p className="text-xs font-medium uppercase tracking-[0.18em] text-black/45">
                    Final Price
                  </p>
                  <p className="mt-2 text-xl font-semibold tracking-tight text-[var(--accent-strong)]">
                    {formatCurrency(event.data.pricing.finalPrice)}
                  </p>
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-3">
                <div className="rounded-[20px] border border-black/10 bg-white/80 px-4 py-4">
                  <p className="text-xs font-medium uppercase tracking-[0.18em] text-black/45">
                    Time Rule
                  </p>
                  <p
                    className={`mt-2 text-lg font-semibold tracking-tight ${getAdjustmentTone(
                      event.data.pricing.timeAdjustment,
                    )}`}
                  >
                    {formatPercentage(event.data.pricing.timeAdjustment)}
                  </p>
                  <p className="mt-2 text-sm leading-6 text-black/65">
                    {
                      event.data.pricing.breakdown.ruleAdjustments.time.reason
                    }
                  </p>
                </div>

                <div className="rounded-[20px] border border-black/10 bg-white/80 px-4 py-4">
                  <p className="text-xs font-medium uppercase tracking-[0.18em] text-black/45">
                    Demand Rule
                  </p>
                  <p
                    className={`mt-2 text-lg font-semibold tracking-tight ${getAdjustmentTone(
                      event.data.pricing.demandAdjustment,
                    )}`}
                  >
                    {formatPercentage(event.data.pricing.demandAdjustment)}
                  </p>
                  <p className="mt-2 text-sm leading-6 text-black/65">
                    {
                      event.data.pricing.breakdown.ruleAdjustments.demand.reason
                    }
                  </p>
                </div>

                <div className="rounded-[20px] border border-black/10 bg-white/80 px-4 py-4">
                  <p className="text-xs font-medium uppercase tracking-[0.18em] text-black/45">
                    Inventory Rule
                  </p>
                  <p
                    className={`mt-2 text-lg font-semibold tracking-tight ${getAdjustmentTone(
                      event.data.pricing.inventoryAdjustment,
                    )}`}
                  >
                    {formatPercentage(event.data.pricing.inventoryAdjustment)}
                  </p>
                  <p className="mt-2 text-sm leading-6 text-black/65">
                    {
                      event.data.pricing.breakdown.ruleAdjustments.inventory.reason
                    }
                  </p>
                </div>
              </div>
            </div>
          </Card>
        </div>

        <div className="grid gap-4 lg:gap-5">
          <Card
            title="Book Tickets"
            description="Submit a booking through the Server Action below. Pricing and inventory will refresh automatically while this page stays open."
          >
            <BookingIntentForm
              eventId={event.data.id}
              finalPrice={event.data.pricing.finalPrice}
              remainingTickets={event.data.remainingTickets}
            />
          </Card>

          <Card
            title="Live Snapshot"
            description="A quick operational view of the current state coming from the backend."
          >
            <div className="grid gap-2 text-sm leading-6 text-black/70">
              <span>Current dynamic price: {formatCurrency(event.data.pricing.finalPrice)}</span>
              <span>Active rules: {event.data.pricing.appliedRules.length > 0 ? event.data.pricing.appliedRules.join(", ") : "No active price increases"}</span>
              <span>Floor price: {formatCurrency(event.data.pricing.breakdown.floorPrice)}</span>
              <span>Ceiling price: {formatCurrency(event.data.pricing.breakdown.ceilingPrice)}</span>
            </div>
          </Card>
        </div>
      </section>
    </AppShell>
  );
}
