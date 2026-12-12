import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { useVirtualizer } from "@tanstack/react-virtual";
import { memo, useCallback, useId, useMemo, useRef } from "react";
import type { Deal } from "@/api/types";
import type { Figures } from "@/lib/board";
import type { Day } from "@/lib/dates";
import { STAGE_NAMES, type Stage } from "@/lib/stages";
import { ColumnHeader } from "./ColumnHeader";
import { DealCardBody, SortableDealCard } from "./DealCard";

export const columnId = (stage: Stage) => `column:${stage}`;

/** A card's usual height, until it's measured: four lines, the name on one. */
export const CARD_HEIGHT = 127;
const GAP = 10;
/**
 * The window's height less the headers above a column's cards and the margin
 * below them: about the height of the cards' area, so the first draw already
 * has its cards. The column is measured straight after.
 */
const AROUND_CARDS = 251;

type Faded = { deal: Deal; index: number } | null;
type Entry = { key: string | number; deal: Deal; faded: boolean };

/**
 * One stage's column: its header, then its cards, which scroll on their own so
 * the board fits the window (spec 2.8). Memoized: while a card is dragged,
 * only the card lists redraw, not the headers.
 */
export const Column = memo(function Column({
  stage,
  deals,
  figures,
  share,
  today,
  faded,
  onAdd,
}: {
  stage: Stage;
  /** The cards in order, including one being dragged over this column. */
  deals: Deal[];
  /** The column's figures, which change only when a card is dropped. */
  figures: Figures;
  share: number;
  today: Day;
  /** A card dragged out of this column, shown faded where it was. */
  faded: Faded;
  onAdd: (stage: Stage) => void;
}) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="flex min-h-0 min-w-[200px] flex-col gap-2.5">
      <ColumnHeader stage={stage} figures={figures} share={share} titleId={titleId} onAdd={onAdd} />
      <ColumnCards stage={stage} deals={deals} today={today} faded={faded} />
    </section>
  );
});

/**
 * The column's cards. Only those in view are drawn, so a column of hundreds
 * stays quick to drag over (spec 2.11, Risk 9).
 */
function ColumnCards({ stage, deals, today, faded }: { stage: Stage; deals: Deal[]; today: Day; faded: Faded }) {
  const { setNodeRef } = useDroppable({ id: columnId(stage) });
  const scroller = useRef<HTMLDivElement | null>(null);
  const setScroller = useCallback(
    (node: HTMLDivElement | null) => {
      scroller.current = node;
      setNodeRef(node);
    },
    [setNodeRef],
  );

  const ids = useMemo(() => deals.map((d) => d.id), [deals]);
  const entries = useMemo(() => {
    const list: Entry[] = deals.map((deal) => ({ key: deal.id, deal, faded: false }));
    if (faded) list.splice(Math.min(faded.index, list.length), 0, { key: `faded-${faded.deal.id}`, deal: faded.deal, faded: true });
    return list;
  }, [deals, faded]);

  const virtualizer = useVirtualizer({
    count: entries.length,
    getScrollElement: () => scroller.current,
    estimateSize: () => CARD_HEIGHT,
    getItemKey: (index) => entries[index].key,
    gap: GAP,
    initialRect: { width: 0, height: Math.max(0, window.innerHeight - AROUND_CARDS) },
    // Two cards beyond each end of the view: more made the board slower to open (PERF-1).
    overscan: 2,
    paddingStart: 2,
    paddingEnd: 12,
  });

  return (
    <SortableContext id={stage} items={ids} strategy={verticalListSortingStrategy}>
      {/* 4 px each side for a card's focus ring; the thin scrollbar sits in the gap beside the column, so cards keep its width. */}
      <div ref={setScroller} className="column-scroll -mr-2.5 -ml-1 min-h-0 flex-1 overflow-y-auto px-1">
        <ol aria-label={`${STAGE_NAMES[stage]} deals`} className="relative" style={{ height: virtualizer.getTotalSize() }}>
          {virtualizer.getVirtualItems().map((item) => {
            const entry = entries[item.index];
            return (
              <li
                key={item.key}
                data-index={item.index}
                ref={virtualizer.measureElement}
                aria-hidden={entry.faded || undefined}
                className="absolute inset-x-0 top-0"
                style={{ transform: `translateY(${item.start}px)` }}
              >
                {entry.faded ? (
                  <div className="pointer-events-none">
                    <DealCardBody deal={entry.deal} today={today} faded />
                  </div>
                ) : (
                  <SortableDealCard deal={entry.deal} today={today} />
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </SortableContext>
  );
}
