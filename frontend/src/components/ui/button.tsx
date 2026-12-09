import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex flex-none items-center justify-center gap-2 rounded-control font-semibold whitespace-nowrap transition-[background-color,color,filter] duration-150 disabled:pointer-events-none disabled:opacity-50 [&_svg]:flex-none",
  {
    variants: {
      variant: {
        /** The screen's main action: Sea Green with Midnight text. */
        primary: "bg-sea-green text-ink hover:brightness-95",
        /** A secondary action inside a panel, filled with the page color. */
        quiet: "bg-page text-ink hover:bg-line",
        /** A secondary action on the page background: white, with the shadow. */
        panel: "bg-panel text-ink shadow-panel hover:bg-sea-mist/30",
        /** An icon or text button with no fill until hovered. */
        ghost: "text-ink-muted hover:bg-page hover:text-ink",
        /** Delete, in Raspberry strong with white text. */
        danger: "bg-raspberry-strong text-white hover:brightness-95",
        /** A button on a Midnight surface. */
        dark: "bg-sea-mist/12 text-white hover:bg-sea-mist/20",
        link: "h-auto px-0 font-medium text-cerulean-strong hover:underline",
      },
      size: {
        default: "h-10 px-4 text-[14px]",
        sm: "h-8 px-3 text-[13px]",
        icon: "size-8 p-0",
      },
    },
    defaultVariants: { variant: "primary", size: "default" },
  },
);

export type ButtonProps = ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean };

export function Button({ className, variant, size, asChild = false, type, ...props }: ButtonProps) {
  const Component = asChild ? Slot.Root : "button";
  return (
    <Component
      type={asChild ? undefined : (type ?? "button")}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}
