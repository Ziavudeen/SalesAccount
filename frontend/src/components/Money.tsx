import { money } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * An amount with its $ sign, in JetBrains Mono. Headline figures add a small
 * "USD" after it (spec 2.10), a space of the amount's size away, as in the mockup.
 */
export function Money({ amount, usd = false, className }: { amount: number; usd?: boolean; className?: string }) {
  return (
    <span className={cn("num whitespace-nowrap", className)}>
      {money(amount)}
      {usd && (
        <>
          {" "}
          <span className="font-sans text-[13px] font-semibold tracking-normal text-ink-muted">USD</span>
        </>
      )}
    </span>
  );
}
