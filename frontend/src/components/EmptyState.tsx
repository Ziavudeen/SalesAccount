import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Says what's missing and offers the action (spec 2.10). */
export function EmptyState({ message, action, className }: { message: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center gap-3 px-4 py-10 text-center", className)}>
      <p className="text-[14px] text-ink-muted">{message}</p>
      {action}
    </div>
  );
}
