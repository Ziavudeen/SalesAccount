import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { STAGE_COLORS, STAGE_NAMES, STATUS_COLORS, STATUS_NAMES, type Stage, type Status } from "@/lib/stages";

const badge = "inline-flex h-[22px] items-center rounded-full px-2.5 text-[12px] leading-none font-semibold whitespace-nowrap";

export function Badge({ className, children }: { className?: string; children: ReactNode }) {
  return <span className={cn(badge, className)}>{children}</span>;
}

/** A stage in its tint with its strong text; Won in Midnight, Lost in Sea Mist (spec 2.9). */
export function StageBadge({ stage, className }: { stage: Stage; className?: string }) {
  return <Badge className={cn(STAGE_COLORS[stage].badge, className)}>{STAGE_NAMES[stage]}</Badge>;
}

export function StatusBadge({ status, className }: { status: Status; className?: string }) {
  return <Badge className={cn(STATUS_COLORS[status].badge, className)}>{STATUS_NAMES[status]}</Badge>;
}

/** LATE-2: Raspberry strong with white text. */
export function LateBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center rounded-full bg-raspberry-strong px-2 text-[11px] leading-none font-semibold whitespace-nowrap text-white",
        className,
      )}
    >
      Late
    </span>
  );
}

/** A stage's dot, for keys beside charts and in lists. */
export function StageDot({ stage, className }: { stage: Stage; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("inline-block size-2.5 flex-none rounded-full", className)}
      style={{ background: STAGE_COLORS[stage].mark }}
    />
  );
}
