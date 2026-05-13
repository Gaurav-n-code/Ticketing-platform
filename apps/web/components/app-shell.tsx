import Link from "next/link";

const navigationItems = [
  { href: "/events", label: "Events" },
  { href: "/my-bookings", label: "My Bookings" },
  { href: "/bookings/success", label: "Success Route" },
] as const;

/**
 * Shared page shell for the frontend route skeleton.
 */
export function AppShell({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <main className="min-h-screen px-4 py-6 text-[var(--foreground)] sm:px-6 sm:py-8 lg:px-12 lg:py-10">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 lg:gap-6">
        <header className="flex flex-col gap-4 rounded-[28px] border border-[var(--surface-border)] bg-[var(--surface)] px-5 py-4 shadow-[0_20px_80px_rgba(26,31,22,0.08)] backdrop-blur sm:px-6 sm:py-5 md:flex-row md:items-center md:justify-between">
          <Link href="/" className="text-lg font-semibold tracking-tight sm:text-[1.15rem]">
            Ticketing Platform
          </Link>
          <nav className="flex flex-wrap items-center gap-2.5 text-sm text-black/70">
            {navigationItems.map((item) => (
              <Link
                className="inline-flex items-center justify-center rounded-full border border-black/10 px-4 py-2 text-center transition hover:bg-white/70"
                href={item.href}
                key={item.href}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </header>

        {children}
      </div>
    </main>
  );
}
