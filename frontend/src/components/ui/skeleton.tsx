import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** A grey placeholder shape shown while loading (spec 2.8). */
export function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return <div aria-hidden="true" className={cn("animate-pulse rounded-[8px] bg-line/80", className)} {...props} />;
}
