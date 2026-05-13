import Link from "next/link";
import { cookies } from "next/headers";
import { Card } from "@repo/ui";
import { z } from "zod";
import { AppShell } from "../../components/app-shell";
import { BookingHistoryFilterForm } from "../../components/bookings/booking-history-filter-form";
import { EmptyState } from "../../components/empty-state";
import { PageHeader } from "../../components/page-header";
import { bookingHistoryEmailCookieName } from "./cookie";
import { getBookings } from "../../lib/api/bookings";
import { formatCurrency, formatDateTime } from "../../lib/formatters";
import {
  createEmptyPaginatedResponse,
  getApiErrorMessage,
  getSingleSearchParam,
} from "../../lib/page-data";
import type { BookingHistoryItem } from "../../lib/api/types";

export const dynamic = "force-dynamic";

const eventIdFilterSchema = z.string().uuid();
const userEmailFilterSchema = z.string().trim().email();

type PriceComparison = Readonly<{
  detail: string;
  label: string;
  toneClassName: string;
}>;

function createPriceComparison(
  pricePaid: number,
  currentPrice: number | null,
): PriceComparison {
  if (currentPrice === null) {
    return {
      detail: "The live event price is unavailable right now.",
      label: "Current price unavailable",
      toneClassName: "text-black/60",
    };
  }

  const difference = currentPrice - pricePaid;

  if (Math.abs(difference) < 0.005) {
    return {
      detail: "Your booked price matches the current live ticket price.",
      label: "Same as current price",
      toneClassName: "text-black/70",
    };
  }

  if (difference > 0) {
    return {
      detail: `You paid ${formatCurrency(difference)} less than the current ticket price.`,
      label: `${formatCurrency(difference)} below current`,
      toneClassName: "text-emerald-700",
    };
  }

  return {
    detail: `You paid ${formatCurrency(Math.abs(difference))} more than the current ticket price.`,
    label: `${formatCurrency(Math.abs(difference))} above current`,
    toneClassName: "text-[var(--accent-strong)]",
  };
}

/**
 * User-scoped booking history route with live event-price comparisons.
 */
export default async function MyBookingsPage({
  searchParams,
}: Readonly<{
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}>) {
  const params = await searchParams;
  const cookieStore = await cookies();
  const eventId = getSingleSearchParam(params["eventId"]);
  const queryUserEmail = getSingleSearchParam(params["userEmail"]);
  const cookieUserEmail =
    cookieStore.get(bookingHistoryEmailCookieName)?.value ?? undefined;
  const userEmail = queryUserEmail ?? cookieUserEmail;
  const parsedEventId = eventIdFilterSchema.safeParse(eventId);
  const parsedUserEmail = userEmailFilterSchema.safeParse(userEmail);
  const eventIdFilter = parsedEventId.success ? parsedEventId.data : undefined;
  const userEmailFilter = parsedUserEmail.success
    ? parsedUserEmail.data.toLowerCase()
    : undefined;
  let response = createEmptyPaginatedResponse<BookingHistoryItem>();
  let loadError: string | null = null;

  if (userEmail && !parsedUserEmail.success) {
    loadError = "Enter a valid email address to view booking history.";
  } else if (eventId && !parsedEventId.success) {
    loadError =
      "The selected event filter is invalid. Use a valid event UUID or clear the filter.";
  } else if (!userEmailFilter) {
    loadError = "Enter your booking email address to load booking history.";
  } else {
    try {
      response = await getBookings({
        eventId: eventIdFilter,
        page: 1,
        pageSize: 20,
        userEmail: userEmailFilter,
      });
    } catch (error: unknown) {
      loadError = getApiErrorMessage(error, {
        fallbackMessage: "Booking history is temporarily unavailable.",
        statusMessages: {
          400: "Enter your booking email address with an optional valid event filter.",
        },
      });
    }
  }

  const bookings = response.data;

  return (
    <AppShell>
      <PageHeader
        eyebrow="My Bookings"
        title="See how your booking price compares to live event pricing."
        description="Load your booking history by checkout email, compare what you paid against current ticket prices, and jump back into event details when you want more context."
      />

      <section className="grid gap-5 lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-6">
        <Card
          title="Booking Lookup"
          description="Use the booking email address from checkout, with an optional event filter. Your last used email is remembered on this device."
        >
          <BookingHistoryFilterForm
            defaultEventId={eventIdFilter ?? ""}
            defaultUserEmail={userEmailFilter ?? ""}
          />
        </Card>

        {loadError ? (
          <EmptyState
            title="Booking history is unavailable"
            description={loadError}
          />
        ) : response.data.length === 0 ? (
          <EmptyState
            title="No bookings found"
            description={
              userEmailFilter
                ? "No bookings matched this email and filter combination yet."
                : "Enter your booking email address once to view your booking history."
            }
          />
        ) : (
          <section className="grid gap-4 lg:gap-5">
            <div className="flex flex-col gap-3 rounded-[24px] border border-[var(--surface-border)] bg-[var(--surface)] px-5 py-4 shadow-[0_18px_60px_rgba(26,31,22,0.05)] sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div>
                <p className="text-sm font-medium uppercase tracking-[0.22em] text-[var(--accent)]">
                  Booking history
                </p>
                <p className="mt-1 text-sm text-black/65">
                  Showing {bookings.length} of {response.pagination.totalItems} bookings for {userEmailFilter}.
                </p>
              </div>

              <div className="text-sm text-black/60 sm:text-right">
                Page {response.pagination.page}
                {response.pagination.totalPages > 0
                  ? ` of ${response.pagination.totalPages}`
                  : ""}
              </div>
            </div>

            <section className="grid gap-4 md:grid-cols-2">
              {bookings.map((booking) => {
                const comparison = createPriceComparison(
                  booking.pricePaid,
                  booking.event?.currentPrice ?? null,
                );

                return (
                  <Card
                    key={booking.id}
                    title={booking.event?.name ?? "Event unavailable"}
                    description={
                      booking.event?.eventDate && booking.event?.venue
                        ? `${booking.event.venue} • ${formatDateTime(booking.event.eventDate)}`
                        : `Booked ${formatDateTime(booking.createdAt)}`
                    }
                  >
                    <div className="grid gap-5">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="rounded-[20px] border border-black/8 bg-[rgba(142,75,44,0.08)] px-4 py-4">
                          <p className="text-xs font-medium uppercase tracking-[0.18em] text-black/45">
                            Price Paid
                          </p>
                          <p className="mt-2 text-2xl font-semibold tracking-tight text-[var(--accent-strong)]">
                            {formatCurrency(booking.pricePaid)}
                          </p>
                          <p className="mt-2 text-xs text-black/55">
                            Per ticket at booking time
                          </p>
                        </div>

                        <div className="rounded-[20px] border border-black/8 bg-black/[0.035] px-4 py-4">
                          <p className="text-xs font-medium uppercase tracking-[0.18em] text-black/45">
                            Current Price
                          </p>
                          <p className="mt-2 text-2xl font-semibold tracking-tight">
                            {booking.event === null
                              ? "Unavailable"
                              : formatCurrency(booking.event.currentPrice)}
                          </p>
                          <p className="mt-2 text-xs text-black/55">
                            Live event price today
                          </p>
                        </div>
                      </div>

                      <div className="grid gap-2 text-sm leading-6 text-black/70">
                        <span>Quantity: {booking.quantity}</span>
                        <span>Booked on: {formatDateTime(booking.createdAt)}</span>
                        <span>Booking id: {booking.id}</span>
                      </div>

                      <div className="rounded-[20px] border border-black/10 bg-white/85 px-4 py-4">
                        <p className="text-xs font-medium uppercase tracking-[0.18em] text-black/45">
                          Price comparison
                        </p>
                        <p
                          className={`mt-2 text-lg font-semibold tracking-tight ${comparison.toneClassName}`}
                        >
                          {comparison.label}
                        </p>
                        <p className="mt-2 text-sm leading-6 text-black/65">
                          {comparison.detail}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-sm">
                        {booking.event ? (
                          <Link
                            className="inline-flex min-h-10 items-center justify-center rounded-full border border-black/10 px-4 py-2 text-center transition hover:bg-black/5"
                            href={`/events/${booking.eventId}`}
                          >
                            View event
                          </Link>
                        ) : null}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </section>
          </section>
        )}
      </section>
    </AppShell>
  );
}
