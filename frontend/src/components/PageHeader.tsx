import type { ReactNode } from "react";

/**
 * Each screen starts with its title and, on the right, its main action
 * (spec 2.8). No line under it.
 */
export function PageHeader({
  title,
  badges,
  accent,
  subtitle,
  actions,
}: {
  title: ReactNode;
  /** Shown beside the title, such as a stage and "Late". */
  badges?: ReactNode;
  /** The dashboard's line in Instrument Serif, under the title. */
  accent?: ReactNode;
  /** A line under the title, such as an organization's industry and website. */
  subtitle?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-[22px] flex flex-wrap items-end gap-x-6 gap-y-3">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <h1 className="text-[28px] leading-[34px] font-semibold tracking-[-0.015em] break-words">{title}</h1>
          {badges}
        </div>
        {subtitle && <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] text-ink-muted">{subtitle}</div>}
        {accent && <p className="font-serif text-[22px] leading-[28px] text-ink-muted italic">{accent}</p>}
      </div>
      {actions && <div className="ml-auto flex items-center gap-2.5">{actions}</div>}
    </header>
  );
}
