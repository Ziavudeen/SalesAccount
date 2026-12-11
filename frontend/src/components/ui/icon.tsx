import { ArrowDown, ArrowRightLeft, ArrowUp, Calendar, Mail, Pencil, Phone, StickyNote, Trash2, type LucideIcon } from "lucide-react";

// Icons drawn many times on one screen, such as each table row's Edit and
// Delete or each card's calendar, are drawn once in <IconSprite>, and every
// copy is an <svg> that points at it with <use>. A lucide icon is two
// components and up to six elements each time it's drawn, and with 100 on a
// page that took a table past 200 ms (PERF-1).
const SPRITE = {
  pencil: Pencil,
  trash: Trash2,
  calendar: Calendar,
  note: StickyNote,
  call: Phone,
  email: Mail,
  stage: ArrowRightLeft,
  "arrow-up": ArrowUp,
  "arrow-down": ArrowDown,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof SPRITE;

/** The drawings every <Icon> points at, once for the whole app. */
export function IconSprite() {
  return (
    <svg aria-hidden="true" width="0" height="0" style={{ position: "absolute", overflow: "hidden" }}>
      {Object.entries(SPRITE).map(([name, Drawing]) => (
        <symbol key={name} id={`icon-${name}`} viewBox="0 0 24 24">
          <Drawing />
        </symbol>
      ))}
    </svg>
  );
}

/** A lucide icon from the sprite, `size` pixels square, in the color of its text. */
export function Icon({ name, size = 16, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} aria-hidden="true" className={className}>
      <use href={`#icon-${name}`} />
    </svg>
  );
}
