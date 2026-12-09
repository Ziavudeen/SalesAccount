import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// The brand's own names in theme.css, so a class passed to a component
// replaces the component's own one of the same kind.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      color: [
        "white",
        "page",
        "panel",
        "ink",
        "ink-muted",
        "line",
        "sea-green",
        "sea-green-strong",
        "sea-green-tint",
        "marigold",
        "marigold-strong",
        "marigold-tint",
        "coral",
        "coral-strong",
        "coral-tint",
        "cerulean",
        "cerulean-strong",
        "cerulean-tint",
        "raspberry",
        "raspberry-strong",
        "raspberry-tint",
        "sea-mist",
        "on-dark-muted",
        "dark-grid",
        "coral-chart",
        "lost-chart",
        "won-tint",
        "lost-tint",
        "check-edge",
      ],
      radius: ["score", "panel", "column", "card", "control"],
      shadow: ["panel", "lift"],
      font: ["sans", "serif", "mono"],
    },
  },
});

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
