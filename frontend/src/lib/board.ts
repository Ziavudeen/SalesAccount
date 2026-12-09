// The pipeline board's arithmetic, so a move and its figures show before the
// server replies (BRD-7). The rules repeat backend/rules.py.

import type { Board, BoardColumn, Deal } from "@/api/types";
import type { Day } from "./dates";
import { isLate } from "./dates";
import { expectedRevenue, shortDate } from "./format";
import { isOpen, STAGE_NAMES, USUAL_PROBABILITY, type Stage } from "./stages";

export type Figures = { count: number; value: number; expected: number };

/** The number, value and expected revenue of some cards (BRD-6). */
export function figures(deals: readonly Deal[]): Figures {
  let value = 0;
  let expected = 0;
  for (const deal of deals) {
    value += deal.value;
    expected += expectedRevenue(deal.value, deal.probability);
  }
  return { count: deals.length, value, expected };
}

/** The board's figures count only open deals (STG-10). */
export function boardFigures(board: Board): Figures {
  return figures(board.columns.filter((column) => isOpen(column.stage)).flatMap((column) => column.deals));
}

/** A column's share of the open value, from 0 to 1. */
export function columnShare(value: number, openValue: number): number {
  return openValue > 0 ? value / openValue : 0;
}

/**
 * The deal after a move to `stage` (STG-4, STG-6 to STG-8): the stage's usual
 * probability, and today's close date on Won or Lost. Reopened or moved between
 * open stages, it keeps its close date. Within its own stage, nothing changes.
 */
export function movedDeal(deal: Deal, stage: Stage, today: Day): Deal {
  if (stage === deal.stage) return deal;
  return { ...deal, stage, probability: USUAL_PROBABILITY[stage], close_date: isOpen(stage) ? deal.close_date : today };
}

/** Where a card lands: its column, and its place there once it has left its old one. */
export type Drop = { stage: Stage; index: number };

/** A card's position from the cards above and below it, as the server works it out. */
export function positionBetween(above: number | null, below: number | null): number {
  if (above === null && below === null) return 1;
  if (above === null) return below! - 1;
  if (below === null) return above + 1;
  return (above + below) / 2;
}

/**
 * The board after a move (BRD-3, BRD-4). Columns and cards the move doesn't
 * touch stay the same objects, so their cards don't redraw.
 */
export function moveCard(board: Board, id: number, drop: Drop, today: Day): Board {
  const deal = board.columns.flatMap((column) => column.deals).find((d) => d.id === id);
  if (!deal) return board;
  const moved = movedDeal(deal, drop.stage, today);
  const columns = board.columns.map((column): BoardColumn => {
    const holds = column.deals.some((d) => d.id === id);
    if (!holds && column.stage !== drop.stage) return column;
    const deals = holds ? column.deals.filter((d) => d.id !== id) : [...column.deals];
    if (column.stage !== drop.stage) return { ...column, deals };
    const index = Math.max(0, Math.min(drop.index, deals.length));
    const position = positionBetween(deals[index - 1]?.position ?? null, deals[index]?.position ?? null);
    deals.splice(index, 0, { ...moved, position });
    return { ...column, deals };
  });
  return { columns };
}

/** The cards now above and below a card, as `POST /api/deals/{id}/move` takes them. */
export function neighbours(board: Board, id: number): { above_id: number | null; below_id: number | null } {
  for (const column of board.columns) {
    const index = column.deals.findIndex((d) => d.id === id);
    if (index >= 0) return { above_id: column.deals[index - 1]?.id ?? null, below_id: column.deals[index + 1]?.id ?? null };
  }
  return { above_id: null, below_id: null };
}

/**
 * The message after a move that changed more than the stage: "Moved to Won.
 * Close date set to today, Dec 9." (spec 2.8), or a reopened deal's (Concern 3).
 */
export function moveMessage(before: Deal, after: Deal, today: Day): string | null {
  if (before.stage === after.stage) return null;
  const stage = STAGE_NAMES[after.stage];
  if (!isOpen(after.stage)) return `Moved to ${stage}. Close date set to today, ${shortDate(today, today)}.`;
  if (isOpen(before.stage)) return null;
  const kept = `Reopened at ${stage}. It keeps its close date, ${shortDate(after.close_date, today)}`;
  return isLate(after.stage, after.close_date, today) ? `${kept}, so it shows as late.` : `${kept}.`;
}
