import type { JSX, ReactNode } from "react";

type CardProps = {
  title: string;
  description: string;
  children?: ReactNode;
};

/**
 * Shared presentation card used by the web app to document architecture sections.
 */
export function Card({ children, description, title }: CardProps): JSX.Element {
  return (
    <article className="rounded-[24px] border border-black/10 bg-white/80 px-5 py-5 shadow-[0_12px_40px_rgba(26,31,22,0.06)] sm:px-6 sm:py-6">
      <div className="flex flex-col gap-3">
        <p className="text-sm font-medium uppercase tracking-[0.2em] text-[var(--accent)]">
          {title}
        </p>
        <p className="text-sm leading-6 text-black/70">{description}</p>
      </div>
      {children ? <div className="mt-5">{children}</div> : null}
    </article>
  );
}
