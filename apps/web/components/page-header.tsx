/**
 * Shared page-intro component for route skeletons.
 */
export function PageHeader({
  description,
  eyebrow,
  title,
}: Readonly<{
  description: string;
  eyebrow: string;
  title: string;
}>) {
  return (
    <section className="rounded-[28px] border border-[var(--surface-border)] bg-[var(--surface)] px-5 py-6 shadow-[0_20px_80px_rgba(26,31,22,0.08)] backdrop-blur sm:px-7 sm:py-8 lg:px-8 lg:py-9">
      <p className="text-sm font-medium uppercase tracking-[0.28em] text-[var(--accent)]">
        {eyebrow}
      </p>
      <h1 className="mt-3 max-w-4xl text-3xl font-semibold leading-tight tracking-tight sm:mt-4 sm:text-4xl lg:text-5xl">
        {title}
      </h1>
      <p className="mt-3 max-w-3xl text-base leading-7 text-black/70 sm:text-[1.05rem]">
        {description}
      </p>
    </section>
  );
}
