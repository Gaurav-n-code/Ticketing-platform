/**
 * Shared loading surface used by route loading boundaries.
 */
export function LoadingStack({
  description,
  title,
}: Readonly<{
  description: string;
  title: string;
}>) {
  return (
    <section className="grid gap-5">
      <div className="rounded-[28px] border border-[var(--surface-border)] bg-[var(--surface)] px-5 py-6 shadow-[0_20px_80px_rgba(26,31,22,0.08)] sm:px-7 sm:py-8">
        <div className="h-4 w-32 animate-pulse rounded-full bg-black/10" />
        <div className="mt-4 h-10 w-3/4 animate-pulse rounded-2xl bg-black/10" />
        <div className="mt-3 h-5 w-2/3 animate-pulse rounded-xl bg-black/10" />
        <p className="mt-6 text-sm text-black/55">{title}</p>
        <p className="mt-1 text-sm text-black/45">{description}</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            className="h-48 animate-pulse rounded-[24px] border border-black/10 bg-white/60"
            key={index}
          />
        ))}
      </div>
    </section>
  );
}
