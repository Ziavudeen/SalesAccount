import { describe, expect, it } from "vitest";
import type { Board, Deal } from "@/api/types";
import { deal } from "@/test/data";
import { STAGES, type Stage } from "./stages";
import { boardFigures, columnShare, figures, moveCard, moveMessage, movedDeal, neighbours, positionBetween } from "./board";

const TODAY = "2026-12-09";
const ORG = { id: 1, name: "Harbor & Pine Logistics" };

function card(id: number, stage: Stage, position: number, extra: Partial<Deal> = {}): Deal {
  const probability = { new: 10, qualified: 25, proposal: 50, negotiation: 75, won: 100, lost: 0 }[stage];
  return deal(id, `Deal ${id}`, ORG, { stage, position, probability, value: 10_000, close_date: "2026-12-20", ...extra });
}

/** New: 1, 2; Qualified: 3, 4, 5; Proposal: 6; Negotiation: none; Won: 7; Lost: 8. */
function board(): Board {
  const cards: Record<Stage, Deal[]> = {
    new: [card(1, "new", 1), card(2, "new", 2, { value: 20_000 })],
    qualified: [card(3, "qualified", 1), card(4, "qualified", 2), card(5, "qualified", 3, { probability: 40 })],
    proposal: [card(6, "proposal", 5)],
    negotiation: [],
    won: [card(7, "won", 1, { value: 50_000, close_date: "2026-12-01" })],
    lost: [card(8, "lost", 1, { value: 5_000, close_date: "2026-11-25" })],
  };
  return { columns: STAGES.map((stage) => ({ stage, deals: cards[stage] })) };
}

const ids = (b: Board, stage: Stage) => b.columns.find((c) => c.stage === stage)!.deals.map((d) => d.id);
const find = (b: Board, id: number) => b.columns.flatMap((c) => c.deals).find((d) => d.id === id)!;

describe("figures (BRD-6)", () => {
  it("counts a column's cards, their value and expected revenue", () => {
    expect(figures(board().columns[1].deals)).toEqual({ count: 3, value: 30_000, expected: 2_500 + 2_500 + 4_000 });
  });

  it("counts only open deals in the board's totals", () => {
    expect(boardFigures(board())).toEqual({ count: 6, value: 70_000, expected: 1_000 + 2_000 + 9_000 + 5_000 });
  });

  it("gives a column's share of the open value", () => {
    expect(columnShare(30_000, 70_000)).toBeCloseTo(3 / 7);
    expect(columnShare(0, 0)).toBe(0);
  });
});

describe("a deal after a move (STG-4 to STG-8)", () => {
  const open = card(6, "proposal", 5, { probability: 33 });

  it("takes the new stage's usual probability and keeps its close date between open stages", () => {
    expect(movedDeal(open, "negotiation", TODAY)).toMatchObject({ stage: "negotiation", probability: 75, close_date: "2026-12-20" });
  });

  it("is fixed at 100% or 0% with today's close date on Won or Lost", () => {
    expect(movedDeal(open, "won", TODAY)).toMatchObject({ stage: "won", probability: 100, close_date: TODAY });
    expect(movedDeal(open, "lost", TODAY)).toMatchObject({ stage: "lost", probability: 0, close_date: TODAY });
  });

  it("keeps the close date it closed with when reopened", () => {
    const won = card(7, "won", 1, { close_date: "2026-12-01" });
    expect(movedDeal(won, "qualified", TODAY)).toMatchObject({ stage: "qualified", probability: 25, close_date: "2026-12-01" });
  });

  it("changes nothing when it stays in its stage, keeping a hand-set probability", () => {
    expect(movedDeal(open, "proposal", TODAY)).toBe(open);
  });
});

describe("moving a card (BRD-3, BRD-4)", () => {
  it("puts it where it was dropped in another column, with the stage rules", () => {
    const after = moveCard(board(), 3, { stage: "proposal", index: 0 }, TODAY);
    expect(ids(after, "qualified")).toEqual([4, 5]);
    expect(ids(after, "proposal")).toEqual([3, 6]);
    expect(find(after, 3)).toMatchObject({ stage: "proposal", probability: 50, position: 4 });
    expect(boardFigures(after)).toEqual({ count: 6, value: 70_000, expected: 1_000 + 2_000 + 2_500 + 4_000 + 5_000 + 5_000 });
  });

  it("moves it up or down its own column", () => {
    expect(ids(moveCard(board(), 3, { stage: "qualified", index: 2 }, TODAY), "qualified")).toEqual([4, 5, 3]);
    expect(ids(moveCard(board(), 5, { stage: "qualified", index: 0 }, TODAY), "qualified")).toEqual([5, 3, 4]);
    expect(find(moveCard(board(), 5, { stage: "qualified", index: 0 }, TODAY), 5)).toMatchObject({ probability: 40, position: 0 });
  });

  it("drops into an empty column", () => {
    const after = moveCard(board(), 6, { stage: "negotiation", index: 0 }, TODAY);
    expect(ids(after, "proposal")).toEqual([]);
    expect(ids(after, "negotiation")).toEqual([6]);
    expect(find(after, 6).position).toBe(1);
  });

  it("leaves the other columns and cards as they were, so they don't redraw", () => {
    const before = board();
    const after = moveCard(before, 3, { stage: "proposal", index: 1 }, TODAY);
    expect(after.columns[0]).toBe(before.columns[0]);
    expect(after.columns[4]).toBe(before.columns[4]);
    expect(find(after, 4)).toBe(find(before, 4));
  });
});

describe("the cards above and below a drop", () => {
  it("at the top, the bottom and the middle of another column", () => {
    const b = board();
    expect(neighbours(moveCard(b, 1, { stage: "qualified", index: 0 }, TODAY), 1)).toEqual({ above_id: null, below_id: 3 });
    expect(neighbours(moveCard(b, 1, { stage: "qualified", index: 3 }, TODAY), 1)).toEqual({ above_id: 5, below_id: null });
    expect(neighbours(moveCard(b, 1, { stage: "qualified", index: 1 }, TODAY), 1)).toEqual({ above_id: 3, below_id: 4 });
  });

  it("down and up its own column", () => {
    const b = board();
    expect(neighbours(moveCard(b, 3, { stage: "qualified", index: 1 }, TODAY), 3)).toEqual({ above_id: 4, below_id: 5 });
    expect(neighbours(moveCard(b, 5, { stage: "qualified", index: 1 }, TODAY), 5)).toEqual({ above_id: 3, below_id: 4 });
  });

  it("in an empty column", () => {
    expect(neighbours(moveCard(board(), 6, { stage: "negotiation", index: 0 }, TODAY), 6)).toEqual({ above_id: null, below_id: null });
  });

  it("places a card as the server does", () => {
    expect(positionBetween(null, null)).toBe(1);
    expect(positionBetween(null, 3)).toBe(2);
    expect(positionBetween(3, null)).toBe(4);
    expect(positionBetween(1, 2)).toBe(1.5);
  });
});

describe("the message after a move", () => {
  it("says a deal moved to Won or Lost has today's close date (STG-7)", () => {
    const open = card(6, "proposal", 1);
    expect(moveMessage(open, movedDeal(open, "won", TODAY), TODAY)).toBe("Moved to Won. Close date set to today, Dec 9.");
    expect(moveMessage(open, movedDeal(open, "lost", TODAY), TODAY)).toBe("Moved to Lost. Close date set to today, Dec 9.");
  });

  it("says a reopened deal keeps its close date, and shows late when it's past (STG-8)", () => {
    const won = card(7, "won", 1, { close_date: "2026-12-01" });
    expect(moveMessage(won, movedDeal(won, "proposal", TODAY), TODAY)).toBe(
      "Reopened at Proposal. It keeps its close date, Dec 1, so it shows as late.",
    );
    const today = card(7, "won", 1, { close_date: TODAY });
    expect(moveMessage(today, movedDeal(today, "proposal", TODAY), TODAY)).toBe("Reopened at Proposal. It keeps its close date, Dec 9.");
  });

  it("says nothing for a move between open stages or within a column", () => {
    const open = card(6, "proposal", 1);
    expect(moveMessage(open, movedDeal(open, "negotiation", TODAY), TODAY)).toBeNull();
    expect(moveMessage(open, open, TODAY)).toBeNull();
  });
});
