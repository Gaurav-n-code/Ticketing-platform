/**
 * Reusable empty state for architecture-only routes.
 */
export function EmptyState({
  description,
  title,
}: Readonly<{
  description: string;
  title: string;
}>) {
  return (
    <section className="rounded-[24px] border border-dashed border-black/15 bg-white/70 px-5 py-7 text-center shadow-[0_12px_40px_rgba(26,31,22,0.05)] sm:px-8 sm:py-8">
      <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-black/70 sm:mx-auto">
        {description}
      </p>
    </section>
  );
}
