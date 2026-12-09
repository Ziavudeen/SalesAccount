import { describe, expect, it } from "vitest";
import {
  CLOSED_STAGES,
  OPEN_STAGES,
  STAGES,
  STAGE_COLORS,
  STAGE_NAMES,
  STATUSES,
  STATUS_COLORS,
  STATUS_NAMES,
  USUAL_PROBABILITY,
  isOpen,
} from "./stages";

describe("the stage table", () => {
  it("matches STG-1: the stages in order, open then closed", () => {
    expect(STAGES.map((s) => STAGE_NAMES[s])).toEqual(["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"]);
    expect(OPEN_STAGES).toEqual(["new", "qualified", "proposal", "negotiation"]);
    expect(CLOSED_STAGES).toEqual(["won", "lost"]);
  });

  it("matches STG-2: each stage's usual probability", () => {
    expect(STAGES.map((s) => USUAL_PROBABILITY[s])).toEqual([10, 25, 50, 75, 100, 0]);
  });

  it("knows which stages are open", () => {
    expect(STAGES.filter(isOpen)).toEqual(["new", "qualified", "proposal", "negotiation"]);
  });

  it("gives each stage its color (spec 2.9, Concern 1)", () => {
    expect(OPEN_STAGES.map((s) => STAGE_COLORS[s].mark)).toEqual(["#06D6A0", "#FFC145", "#F78C6B", "#118AB2"]);
    expect(STAGE_COLORS.won.mark).toBe("#073B4C");
    expect(STAGE_COLORS.lost.mark).toBe("#CDD8DB");
    expect(STAGE_COLORS.proposal.chart).toBe("#EE7752");
    expect(STAGE_COLORS.lost.chart).toBe("#A9BCC2");
    expect(STAGE_COLORS.won.badge).toBe("bg-ink text-white");
    // Raspberry is kept for alerts only.
    expect(Object.values(STAGE_COLORS).some((c) => c.mark === "#EF476F")).toBe(false);
  });

  it("gives each status its name and color, in the brand's order", () => {
    expect(STATUSES.map((s) => STATUS_NAMES[s])).toEqual(["Lead", "Qualified", "Customer"]);
    expect(STATUSES.map((s) => STATUS_COLORS[s].mark)).toEqual(["#06D6A0", "#FFC145", "#F78C6B"]);
  });
});
