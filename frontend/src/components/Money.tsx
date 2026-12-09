import { money } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * An amount with its $ sign, in JetBrains Mono. Headline figures add a small
 * "USD" after it (spec 2.10).
 */
export function Money({ amount, usd = false, className }: { amount: number; usd?: boolean; className?: string }) {
  return (
    <span className={cn("num whitespace-nowrap", className)}>
      {money(amount)}
      {usd && <span className="ml-1.5 font-sans text-[13px] font-semibold tracking-normal text-ink-muted">USD</span>}
    </span>
  );
}
