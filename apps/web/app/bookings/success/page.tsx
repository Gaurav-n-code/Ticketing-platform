import Link from "next/link";
import { cookies } from "next/headers";
import { z } from "zod";
import { Card } from "@repo/ui";
import { AppShell } from "../../../components/app-shell";
import { EmptyState } from "../../../components/empty-state";
import { PageHeader } from "../../../components/page-header";
import { latestBookingIdCookieName } from "./cookie";
import { getBookingById } from "../../../lib/api/bookings";
import { getEventById } from "../../../lib/api/events";
import { formatCurrency, formatDateTime } from "../../../lib/formatters";
import { getSingleSearchParam } from "../../../lib/page-data";

const bookingSuccessSearchParamsSchema = z.object({
  bookingId: z.string().uuid(),
});

/**
 * Booking success route backed by canonical booking and event data.
 */
export default async function BookingSuccessPage({
  searchParams,
}: Readonly<{
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}>) {
  const params = await searchParams;
  const cookieStore = await cookies();
  const fallbackBookingId =
    cookieStore.get(latestBookingIdCookieName)?.value ?? undefined;
  const parsedSearchParams = bookingSuccessSearchParamsSchema.safeParse({
    bookingId: getSingleSearchParam(params["bookingId"]) ?? fallbackBookingId,
  });

  if (!parsedSearchParams.success) {
    return (
      <AppShell>
        <PageHeader
          eyebrow="Booking Success"
          title="Booking confirmation"
          description="This page shows the confirmed booking after a successful checkout."
        />

        <EmptyState
          title="Invalid booking reference"
          description="Complete a booking first, or open this page from a valid booking confirmation link."
        />
      </AppShell>
    );
  }

  const booking = await getBookingById(parsedSearchParams.data.bookingId);

  if (booking === null) {
    return (
      <AppShell>
        <PageHeader
          eyebrow="Booking Success"
          title="Booking confirmation"
          description="This page shows the confirmed booking after a successful checkout."
        />

        <EmptyState
          title="Booking not found"
          description="We could not find a booking for this confirmation link."
        />
      </AppShell>
    );
  }

  const liveEventResponse = await getEventById(booking.eventId);
  const liveEvent = liveEventResponse?.data ?? null;
  const event = booking.event;
  const totalPaid = booking.pricePaid * booking.quantity;
  const currentPrice = liveEvent?.pricing.finalPrice ?? event?.currentPrice ?? null;
  const eventName = liveEvent?.name ?? event?.name ?? "Event unavailable";
  const eventVenue = liveEvent?.venue ?? event?.venue ?? "Venue unavailable";
  const eventDate = liveEvent?.eventDate ?? event?.eventDate ?? null;
  const priceDifference =
    currentPrice === null ? null : currentPrice - booking.pricePaid;
  const priceDifferenceLabel =
    priceDifference === null
      ? "Current ticket price unavailable"
      : Math.abs(priceDifference) < 0.005
        ? "Matches your booked ticket price"
        : priceDifference > 0
          ? `${formatCurrency(priceDifference)} higher now`
          : `${formatCurrency(Math.abs(priceDifference))} lower now`;
  const priceDifferenceDescription =
    priceDifference === null
      ? "We could not load the live event price for comparison."
      : Math.abs(priceDifference) < 0.005
        ? "Your confirmed ticket price matches the live price right now."
        : priceDifference > 0
          ? `You paid ${formatCurrency(priceDifference)} less per ticket than the current live price.`
          : `You paid ${formatCurrency(Math.abs(priceDifference))} more per ticket than the current live price.`;

  return (
    <AppShell>
      <PageHeader
        eyebrow="Booking Success"
        title="Your booking is confirmed"
        description="This receipt is backed by the stored booking record and the latest live event pricing."
      />

      <section className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(320px,0.9fr)] lg:gap-6">
        <div className="grid gap-4 lg:gap-5">
          <Card
            title="Booking Details"
            description="Canonical booking information loaded from the bookings API."
          >
            <div className="grid gap-x-6 gap-y-3 text-sm leading-6 text-black/70 sm:grid-cols-2">
              <span>Booking id: {booking.id}</span>
              <span>Booked on: {formatDateTime(booking.createdAt)}</span>
              <span>Email: {booking.userEmail}</span>
              <span>Quantity: {booking.quantity}</span>
              <span>Price paid per ticket: {formatCurrency(booking.pricePaid)}</span>
              <span>Total paid: {formatCurrency(totalPaid)}</span>
            </div>
          </Card>

          <Card
            title="Event Information"
            description={
              liveEvent || event
                ? "Latest event details loaded alongside the booking record."
                : "The booking still exists, but the event could not be loaded."
            }
          >
            {liveEvent || event ? (
              <div className="grid gap-x-6 gap-y-3 text-sm leading-6 text-black/70 sm:grid-cols-2">
                <span>Name: {eventName}</span>
                <span>Venue: {eventVenue}</span>
                <span>
                  Date: {eventDate ? formatDateTime(eventDate) : "Unavailable"}
                </span>
                <span>
                  Current live price: {currentPrice === null
                    ? "Unavailable"
                    : formatCurrency(currentPrice)}
                </span>
                <span>Booking email: {booking.userEmail}</span>
                <span>Tickets booked: {booking.quantity}</span>
              </div>
            ) : (
              <p className="text-sm leading-6 text-black/65">
                This event may have been removed or is temporarily unavailable.
              </p>
            )}
          </Card>
        </div>

        <div className="grid gap-4 lg:gap-5">
          <Card
            title="Price Snapshot"
            description="Compare what was paid at checkout with the current live ticket price."
          >
            <div className="grid gap-3">
              <div className="rounded-[20px] border border-black/8 bg-[rgba(142,75,44,0.08)] px-4 py-4">
                <p className="text-xs font-medium uppercase tracking-[0.18em] text-black/45">
                  Price Paid
                </p>
                <p className="mt-2 text-2xl font-semibold tracking-tight text-[var(--accent-strong)]">
                  {formatCurrency(booking.pricePaid)}
                </p>
                <p className="mt-2 text-sm text-black/60">Per ticket at booking time</p>
              </div>

              <div className="rounded-[20px] border border-black/8 bg-black/[0.035] px-4 py-4">
                <p className="text-xs font-medium uppercase tracking-[0.18em] text-black/45">
                  Current Price
                </p>
                <p className="mt-2 text-2xl font-semibold tracking-tight">
                  {currentPrice === null
                    ? "Unavailable"
                    : formatCurrency(currentPrice)}
                </p>
                <p className="mt-2 text-sm text-black/60">
                  Live ticket price right now
                </p>
              </div>

              <div className="rounded-[20px] border border-black/8 bg-white/85 px-4 py-4">
                <p className="text-xs font-medium uppercase tracking-[0.18em] text-black/45">
                  Total Paid
                </p>
                <p className="mt-2 text-2xl font-semibold tracking-tight">
                  {formatCurrency(totalPaid)}
                </p>
                <p className="mt-2 text-sm text-black/60">
                  Quantity multiplied by the stored ticket price
                </p>
              </div>

              <div className="rounded-[20px] border border-black/8 bg-white/85 px-4 py-4">
                <p className="text-xs font-medium uppercase tracking-[0.18em] text-black/45">
                  Price Difference
                </p>
                <p className="mt-2 text-2xl font-semibold tracking-tight">
                  {priceDifferenceLabel}
                </p>
                <p className="mt-2 text-sm text-black/60">
                  {priceDifferenceDescription}
                </p>
              </div>
            </div>
          </Card>

          <div className="flex flex-wrap items-center gap-3 text-sm">
            <Link
              className="inline-flex min-h-10 items-center justify-center rounded-full bg-[var(--accent)] px-4 py-2 text-center font-medium text-white transition hover:bg-[var(--accent-strong)]"
              href="/events"
            >
              Explore more events
            </Link>
            <Link
              className="inline-flex min-h-10 items-center justify-center rounded-full border border-black/10 px-4 py-2 text-center transition hover:bg-black/5"
              href="/my-bookings"
            >
              View booking history
            </Link>
            {event ? (
              <Link
                className="inline-flex min-h-10 items-center justify-center rounded-full border border-black/10 px-4 py-2 text-center transition hover:bg-black/5"
                href={`/events/${booking.eventId}`}
              >
                View event page
              </Link>
            ) : null}
          </div>
        </div>
      </section>
    </AppShell>
  );
}
