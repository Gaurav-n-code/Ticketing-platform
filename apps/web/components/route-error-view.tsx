"use client";

/**
 * Shared client-side error boundary presentation.
 */
export function RouteErrorView({
  description,
  reset,
  title,
}: Readonly<{
  description: string;
  reset: () => void;
  title: string;
}>) {
  return (
    <main className="min-h-screen px-6 py-8 text-[var(--foreground)] sm:px-10 lg:px-16">
      <div className="mx-auto max-w-3xl rounded-[28px] border border-red-900/10 bg-white/85 p-8 shadow-[0_20px_80px_rgba(26,31,22,0.08)]">
        <p className="text-sm font-medium uppercase tracking-[0.28em] text-[var(--accent)]">
          Route Error
        </p>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-4 text-base leading-7 text-black/70">{description}</p>
        <button
          className="mt-6 rounded-full border border-black/10 px-4 py-2 text-sm font-medium transition hover:bg-black/5"
          onClick={reset}
          type="button"
        >
          Retry
        </button>
      </div>
    </main>
  );
}
