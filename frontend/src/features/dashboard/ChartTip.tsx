import type { ReactNode } from "react";

/** A chart's tooltip: a white panel with the shadow (spec 2.9), its title, then label and figure rows. */
export function ChartTip({ title, rows }: { title: string; rows: { label: ReactNode; value: ReactNode; mark?: string }[] }) {
  return (
    <div className="min-w-[180px] rounded-[10px] bg-panel px-3 py-2.5 text-[13px] text-ink shadow-lift">
      <p className="mb-1.5 font-semibold">{title}</p>
      <dl className="flex flex-col gap-1">
        {rows.map((row, index) => (
          <div key={index} className="flex items-center gap-2">
            {row.mark && <i aria-hidden="true" className="size-2.5 flex-none rounded-[3px]" style={{ background: row.mark }} />}
            <dt className="text-ink-muted">{row.label}</dt>
            <dd className="num ml-auto pl-4 font-semibold">{row.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
