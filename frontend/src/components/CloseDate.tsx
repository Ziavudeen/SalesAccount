import { isLate, type Day } from "@/lib/dates";
import { shortDate } from "@/lib/format";
import type { Stage } from "@/lib/stages";
import { cn } from "@/lib/utils";
import { LateBadge } from "./badges";

/** A deal's close date; a late deal adds "Late" and shows its date in the alert color (LATE-2). */
export function CloseDate({ day, stage, today, className }: { day: Day; stage: Stage; today: Day; className?: string }) {
  const late = isLate(stage, day, today);
  return (
    <span className={cn("inline-flex items-center gap-2 whitespace-nowrap", className)}>
      {late && <LateBadge />}
      <span className={cn("num", late && "font-semibold text-raspberry-strong")}>{shortDate(day, today)}</span>
    </span>
  );
}
