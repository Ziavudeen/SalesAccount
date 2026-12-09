// What a screen reader hears while a card is moved with the keyboard (BRD-10).

import type { Announcements, ScreenReaderInstructions, UniqueIdentifier } from "@dnd-kit/core";
import type { Deal } from "@/api/types";
import { STAGE_NAMES, type Stage } from "@/lib/stages";

export const screenReaderInstructions: ScreenReaderInstructions = {
  draggable:
    "To move this deal, press Space to pick it up. Use the arrow keys to move it within its column or to another stage, " +
    "then press Space to drop it, or Escape to cancel. Press Enter to open it.",
};

/** Where a card would land: its column, its place (from 0) and the column's size with it. */
export type Where = { stage: Stage; index: number; size: number };

/**
 * `where` says where the dragged card would land over a card or column, and
 * `name` names a deal. Only a change of place is announced.
 */
export function announcements(
  name: (id: UniqueIdentifier) => string,
  where: (active: UniqueIdentifier, over: UniqueIdentifier) => Where | null,
  origin: () => Stage | null,
): Announcements {
  let last = "";
  const place = (active: UniqueIdentifier, over: UniqueIdentifier) => {
    const at = where(active, over);
    return at ? `${STAGE_NAMES[at.stage]}, position ${at.index + 1} of ${at.size}` : "";
  };
  return {
    onDragStart: ({ active }) => {
      last = place(active.id, active.id);
      return `Picked up ${name(active.id)}, in ${last}.`;
    },
    onDragOver: ({ active, over }) => {
      const now = over ? place(active.id, over.id) : "";
      if (now === last) return undefined;
      last = now;
      return now ? `${name(active.id)} is over ${now}.` : `${name(active.id)} is outside the columns.`;
    },
    onDragEnd: ({ active, over }) => {
      const at = over ? place(active.id, over.id) : "";
      return at ? `Dropped ${name(active.id)} in ${at}.` : `${name(active.id)} was put back where it was.`;
    },
    onDragCancel: ({ active }) => {
      const stage = origin();
      return `Move cancelled. ${name(active.id)} went back to ${stage ? STAGE_NAMES[stage] : "its column"}.`;
    },
  };
}

export function dealName(deals: Map<number, Deal>, id: UniqueIdentifier): string {
  return deals.get(Number(id))?.name ?? "The deal";
}
