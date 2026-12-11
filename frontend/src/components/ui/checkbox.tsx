import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/**
 * A white box with a soft inset edge; Sea Green with a Midnight tick once
 * checked. A native checkbox drawn to the brand: the dashboard shows dozens,
 * and Radix's drew each of them twice as it appeared (PERF-1).
 */
export function Checkbox({
  className,
  onChange,
  onCheckedChange,
  ...props
}: Omit<ComponentProps<"input">, "type"> & { onCheckedChange?: (checked: boolean) => void }) {
  return (
    <input
      type="checkbox"
      className={cn(
        "size-5 flex-none cursor-pointer appearance-none rounded-[6px] bg-white shadow-[inset_0_0_0_1.5px_var(--color-check-edge)] transition-colors duration-150 checkbox-tick hover:not-checked:shadow-[inset_0_0_0_1.5px_var(--color-ink-muted)] checked:bg-sea-green checked:shadow-none disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      onChange={(event) => {
        onChange?.(event);
        onCheckedChange?.(event.target.checked);
      }}
      {...props}
    />
  );
}
