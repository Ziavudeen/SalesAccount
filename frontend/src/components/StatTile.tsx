import { useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A figure panel: a label, a large figure and a line under it. */
export function StatTile({
  label,
  value,
  sub,
  className,
}: {
  label: ReactNode;
  value: ReactNode;
  sub?: ReactNode;
  className?: string;
}) {
  const labelId = useId();
  return (
    <section aria-labelledby={labelId} className={cn("min-w-0 rounded-panel bg-panel px-6 pt-[22px] pb-6 shadow-panel", className)}>
      <h2 id={labelId} className="text-[13px] font-medium text-ink-muted">
        {label}
      </h2>
      <div className="num mt-1.5 text-[30px] leading-[42px] font-semibold tracking-[-0.02em] whitespace-nowrap">{value}</div>
      {sub && <p className="mt-1 text-[13px] text-ink-muted">{sub}</p>}
    </section>
  );
}

/** A smaller figure, such as a deal's value on its page or the board's header. */
export function Figure({ label, value, className }: { label: ReactNode; value: ReactNode; className?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      <dt className="text-[12px] font-semibold text-ink-muted">{label}</dt>
      <dd className="num mt-0.5 text-[18px] leading-6 font-semibold whitespace-nowrap">{value}</dd>
    </div>
  );
}
