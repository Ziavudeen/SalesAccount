import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** Inputs are filled with the page color instead of outlined (spec 2.9). */
export const fieldClasses =
  "w-full rounded-control bg-page px-3 text-[14px] text-ink placeholder:text-ink-muted/75 outline-offset-1 transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:bg-raspberry-tint";

export function Input({ className, type = "text", ...props }: ComponentProps<"input">) {
  return <input type={type} className={cn(fieldClasses, "h-10", className)} {...props} />;
}
