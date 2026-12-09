import { Check } from "lucide-react";
import { Checkbox as CheckboxPrimitive } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** A white box with a soft inset edge; Sea Green with a Midnight tick once checked. */
export function Checkbox({ className, ...props }: ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      className={cn(
        "grid size-5 flex-none place-items-center rounded-[6px] bg-white shadow-[inset_0_0_0_1.5px_var(--color-check-edge)] transition-colors duration-150 hover:shadow-[inset_0_0_0_1.5px_var(--color-ink-muted)] disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-sea-green data-[state=checked]:shadow-none",
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator>
        <Check size={14} strokeWidth={3} aria-hidden="true" className="text-ink" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}
