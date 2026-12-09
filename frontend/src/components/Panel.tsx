import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A white panel: rounded, no outline, the soft shadow (spec 2.9). */
export function Panel({ className, ...props }: ComponentProps<"section">) {
  return <section className={cn("min-w-0 rounded-panel bg-panel px-6 pt-[22px] pb-6 shadow-panel", className)} {...props} />;
}

export function PanelHeader({ title, sub, actions, id }: { title: ReactNode; sub?: ReactNode; actions?: ReactNode; id?: string }) {
  return (
    <div className="mb-[18px] flex items-start justify-between gap-4">
      <div className="min-w-0">
        <h2 id={id} className="text-[16px] leading-[22px] font-semibold">
          {title}
        </h2>
        {sub && <p className="mt-0.5 text-[13px] text-ink-muted">{sub}</p>}
      </div>
      {actions && <div className="flex flex-none items-center gap-2">{actions}</div>}
    </div>
  );
}
