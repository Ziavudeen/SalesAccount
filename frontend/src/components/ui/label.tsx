import { Label as LabelPrimitive } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** Labels are 12 px, semibold and muted (spec 2.9). */
export function Label({ className, ...props }: ComponentProps<typeof LabelPrimitive.Root>) {
  return <LabelPrimitive.Root className={cn("text-[12px] leading-4 font-semibold text-ink-muted", className)} {...props} />;
}
