import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MeasuringStrategy,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import { arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { useCallback, useMemo, useRef, useState } from "react";
import { usePipeline } from "@/api/pipeline";
import type { Board, Deal } from "@/api/types";
import { ErrorState } from "@/components/ErrorState";
import { PageHeader } from "@/components/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { useDocumentTitle } from "@/components/useDocumentTitle";
import { boardFigures, columnShare, figures, moveCard, moveMessage, movedDeal, neighbours } from "@/lib/board";
import { todayDay, type Day } from "@/lib/dates";
import { STAGES, type Stage } from "@/lib/stages";
import { DealForm } from "../deals/DealForm";
import { announcements, dealName, screenReaderInstructions } from "./announcements";
import { BoardHeader } from "./BoardHeader";
import { CARD_HEIGHT, Column } from "./Column";
import { DealCardBody, GapHeight } from "./DealCard";
import { useMoveDeal } from "./useMoveDeal";

/** The pipeline board (spec 1.8, 2.8). */
export function PipelinePage() {
  useDocumentTitle("Pipeline");
  const pipeline = usePipeline();
  const [adding, setAdding] = useState<{ stage: Stage } | null>(null);
  const add = useCallback((stage: Stage) => setAdding({ stage }), []);
  const today = todayDay();

  return (
    // The board fits the window, 24 px from its bottom as in the mockup: the main
    // area's 40 px bottom padding is pulled in by 16 px here.
    <div className="-mb-4 flex h-[calc(100dvh-52px)] min-h-[560px] flex-col">
      {pipeline.isPending ? (
        <BoardPlaceholder />
      ) : pipeline.isError ? (
        <>
          <PageHeader title="Pipeline" />
          <ErrorState what="the pipeline" onRetry={() => void pipeline.refetch()} />
        </>
      ) : (
        <PipelineBoard board={pipeline.data} today={today} onAdd={add} />
      )}
      <DealForm
        key={adding?.stage ?? "closed"}
        open={adding !== null}
        onOpenChange={(open) => !open && setAdding(null)}
        preset={adding ? { stage: adding.stage } : undefined}
      />
    </div>
  );
}

function BoardPlaceholder() {
  return (
    <div role="status" aria-label="Loading" className="flex min-h-0 flex-1 flex-col">
      <PageHeader title="Pipeline" />
      <div className="grid min-h-0 flex-1 grid-cols-[repeat(6,minmax(200px,1fr))] gap-3.5 overflow-hidden">
        {STAGES.map((stage) => (
          <div key={stage} className="flex flex-col gap-2.5">
            <Skeleton className="h-[104px] rounded-column" />
            <Skeleton className="h-[127px] rounded-card" />
            <Skeleton className="h-[127px] rounded-card" />
          </div>
        ))}
      </div>
    </div>
  );
}

type Items = Record<Stage, number[]>;
type Drag = { id: number; from: Stage; fromIndex: number; height: number };

function itemsOf(board: Board): Items {
  return Object.fromEntries(board.columns.map((column) => [column.stage, column.deals.map((d) => d.id)])) as Items;
}

const COLUMN_PREFIX = "column:";

/** The column a card or a column's id belongs to, in `items`. */
function stageOf(id: UniqueIdentifier, items: Items): Stage | null {
  if (typeof id === "string" && id.startsWith(COLUMN_PREFIX)) return id.slice(COLUMN_PREFIX.length) as Stage;
  return STAGES.find((stage) => items[stage].includes(Number(id))) ?? null;
}

function PipelineBoard({ board, today, onAdd }: { board: Board; today: Day; onAdd: (stage: Stage) => void }) {
  const move = useMoveDeal();

  // The board as dropped, until the cache has it, so a card never jumps back
  // for a moment between the drop and the cached board's change (BRD-7).
  const [dropped, setDropped] = useState<{ board: Board; from: Board } | null>(null);
  const shown = dropped && dropped.from === board ? dropped.board : board;

  // While a card is dragged: the cards in each column, with it where it's over.
  const [items, setItems] = useState<Items | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);

  const deals = useMemo(() => new Map<number, Deal>(shown.columns.flatMap((c) => c.deals.map((d) => [d.id, d] as const))), [shown]);
  const shownItems = useMemo(() => itemsOf(shown), [shown]);
  const current = items ?? shownItems;
  // Each column's cards, kept the same array while its ids are, so an
  // untouched column doesn't redraw during a drag.
  const cache = useMemo(() => new WeakMap<number[], Deal[]>(), [deals]);
  const cardsOf = (ids: number[]): Deal[] => {
    let cards = cache.get(ids);
    if (!cards) {
      cards = ids.map((id) => deals.get(id)).filter((d): d is Deal => d !== undefined);
      cache.set(ids, cards);
    }
    return cards;
  };
  const open = useMemo(() => boardFigures(shown), [shown]);
  const columnFigures = useMemo(() => Object.fromEntries(shown.columns.map((c) => [c.stage, figures(c.deals)])), [shown]);

  // The announcements read the latest state, not the state when they were made.
  const live = useRef({ current, drag, deals });
  live.current = { current, drag, deals };
  const accessibility = useMemo(
    () => ({
      screenReaderInstructions,
      announcements: announcements(
        (id) => dealName(live.current.deals, id),
        (active, over) => {
          const stage = stageOf(over, live.current.current);
          if (!stage) return null;
          const ids = live.current.current[stage];
          const here = ids.includes(Number(active));
          const size = here ? ids.length : ids.length + 1;
          // Over a card, it takes that card's place; over the column, it goes last.
          const index = typeof over === "number" ? ids.indexOf(over) : here ? ids.indexOf(Number(active)) : ids.length;
          return { stage, index: Math.max(0, index), size };
        },
        () => live.current.drag?.from ?? null,
      ),
    }),
    [],
  );

  const sensors = useSensors(
    // A few pixels before a drag starts, so a click still opens the deal (BRD-9).
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    // Space to pick up and drop, the arrows to move, Escape to cancel (BRD-10).
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space"] },
    }),
  );

  function start({ active }: DragStartEvent) {
    const id = Number(active.id);
    const from = stageOf(id, shownItems);
    if (!from) return;
    setItems(shownItems);
    setDrag({ id, from, fromIndex: shownItems[from].indexOf(id), height: active.rect.current.initial?.height ?? CARD_HEIGHT });
  }

  /** Over another column, the card moves into it, above or below the card it's over. */
  function over({ active, over: target }: DragOverEvent) {
    if (!target) return;
    setItems((previous) => {
      if (!previous) return previous;
      const from = stageOf(active.id, previous);
      const to = stageOf(target.id, previous);
      if (!from || !to || from === to) return previous;
      const id = Number(active.id);
      const ids = previous[to];
      let index = ids.length;
      if (typeof target.id === "number") {
        const translated = active.rect.current.translated;
        const below = translated !== null && translated.top > target.rect.top + target.rect.height / 2;
        index = ids.indexOf(target.id) + (below ? 1 : 0);
      }
      return { ...previous, [from]: previous[from].filter((x) => x !== id), [to]: [...ids.slice(0, index), id, ...ids.slice(index)] };
    });
  }

  function end({ active, over: target }: DragEndEvent) {
    const { current: placed, drag: dragged } = live.current;
    setItems(null);
    setDrag(null);
    if (!target || !dragged) return;
    const stage = stageOf(active.id, placed);
    const targetStage = stageOf(target.id, placed);
    if (!stage || !targetStage) return;

    let ids = placed[stage];
    if (stage === targetStage && typeof target.id === "number") {
      const from = ids.indexOf(dragged.id);
      const to = ids.indexOf(target.id);
      if (from !== to) ids = arrayMove(ids, from, to);
    }
    const index = ids.indexOf(dragged.id);
    if (stage === dragged.from && index === dragged.fromIndex) return;

    const deal = deals.get(dragged.id);
    if (!deal) return;
    const next = moveCard(shown, dragged.id, { stage, index }, today);
    setDropped({ board: next, from: board });
    move.mutate(
      {
        id: dragged.id,
        stage,
        ...neighbours(next, dragged.id),
        before: shown,
        next,
        message: moveMessage(deal, movedDeal(deal, stage, today), today),
      },
      { onSettled: () => setDropped(null) },
    );
  }

  function cancel() {
    setItems(null);
    setDrag(null);
  }

  const lifted = drag ? deals.get(drag.id) : undefined;
  const fadedIn = drag && lifted && stageOf(drag.id, current) !== drag.from ? drag.from : null;
  const faded = useMemo(() => (fadedIn && lifted && drag ? { deal: lifted, index: drag.fromIndex } : null), [fadedIn, lifted, drag]);
  const addNew = useCallback(() => onAdd("new"), [onAdd]);
  return (
    <>
      <BoardHeader figures={open} onAdd={addNew} />
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
        accessibility={accessibility}
        onDragStart={start}
        onDragOver={over}
        onDragEnd={end}
        onDragCancel={cancel}
      >
        {/* Six columns of at least 200 px; on a narrow screen the board scrolls sideways. */}
        <GapHeight value={drag?.height ?? CARD_HEIGHT}>
        <div className="-mr-2.5 -ml-1.5 min-h-0 flex-1 overflow-x-auto pr-2.5 pl-1.5">
          <div className="grid h-full grid-cols-[repeat(6,minmax(200px,1fr))] gap-3.5">
            {STAGES.map((stage) => {
              const stageFigures = columnFigures[stage];
              return (
                <Column
                  key={stage}
                  stage={stage}
                  deals={cardsOf(current[stage])}
                  figures={stageFigures}
                  share={columnShare(stageFigures.value, open.value)}
                  today={today}
                  faded={fadedIn === stage ? faded : null}
                  onAdd={onAdd}
                />
              );
            })}
          </div>
        </div>
        </GapHeight>
        <DragOverlay dropAnimation={{ duration: 150, easing: "ease-out" }}>
          {lifted && <DealCardBody deal={lifted} today={today} lifted />}
        </DragOverlay>
      </DndContext>
    </>
  );
}
