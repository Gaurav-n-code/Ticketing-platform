import Link from "next/link";
import { Card } from "@repo/ui";
import { AppShell } from "../components/app-shell";
import { PageHeader } from "../components/page-header";
import { webEnv } from "../lib/env";

const routeCards = [
  {
    href: "/events",
    title: "/events",
    description:
      "Upcoming events listing route powered by a shared API client and server-rendered data fetches.",
  },
  {
    href: "/events",
    title: "/events/[id]",
    description:
      "Dynamic event detail route prepared for live pricing, booking actions, and route-level loading states.",
  },
  {
    href: "/bookings/success",
    title: "/bookings/success",
    description:
      "Booking confirmation route ready for redirect-based server action flows.",
  },
  {
    href: "/my-bookings",
    title: "/my-bookings",
    description:
      "Booking history route scaffold with a shared filtering form and paginated API integration.",
  },
] as const;

/**
 * Frontend architecture landing page.
 * This stays intentionally lightweight while linking the route skeletons together.
 */
export default function HomePage() {
  return (
    <AppShell>
      <PageHeader
        eyebrow="Frontend Architecture"
        title="Next.js App Router foundation for the ticketing platform."
        description={`Server Components, Server Actions, route boundaries, and a shared API layer are wired to ${webEnv.NEXT_PUBLIC_API_URL}.`}
      />

      <section className="grid gap-4 md:grid-cols-2">
        {routeCards.map((route) => (
          <Link href={route.href} key={route.title}>
            <Card description={route.description} title={route.title}>
              <span className="inline-flex rounded-full border border-black/10 px-3 py-1 text-xs font-medium uppercase tracking-[0.18em] text-[var(--accent)]">
                Route Skeleton
              </span>
            </Card>
          </Link>
        ))}
      </section>
    </AppShell>
  );
}
