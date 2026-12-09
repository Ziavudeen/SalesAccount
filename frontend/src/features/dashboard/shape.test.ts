import { describe, expect, it } from "vitest";
import type { MonthFigures } from "@/api/types";
import {
  bestMonth,
  countTicks,
  funnelShape,
  monthPoints,
  monthTitle,
  niceTicks,
  pipelineShape,
  revenueTicks,
  scoreboardTitle,
  thisMonth,
  verdict,
} from "./shape";

function months(revenues: number[], last = "2026-12"): MonthFigures[] {
  const [year, month] = last.split("-").map(Number);
  return revenues.map((revenue, index) => {
    const back = revenues.length - 1 - index;
    const date = new Date(year, month - 1 - back, 1);
    return {
      month: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`,
      revenue_won: revenue,
      deals_won: revenue > 0 ? 1 : 0,
      deals_lost: index % 3 === 0 ? 1 : 0,
    };
  });
}

const twelve = [70_000, 41_000, 75_000, 50_000, 90_000, 30_000, 65_000, 68_000, 112_000, 0, 72_000, 41_500];

describe("this month (DSH-2)", () => {
  it("shows progress short of the target, what's still to go and the days left", () => {
    const figures = thisMonth({ today: "2026-12-09", monthly_target: 60_000, months: months(twelve) });
    expect(figures.revenue).toBe(41_500);
    expect(figures.won).toBe(1);
    expect(figures.progress).toBeCloseTo(0.6917, 3);
    expect(figures.toGo).toBe(18_500);
    expect(figures.beatenBy).toBe(0);
    expect(figures.daysLeft).toBe(23);
  });

  it("passes 100% and says by how much the target is beaten", () => {
    const figures = thisMonth({ today: "2026-12-31", monthly_target: 60_000, months: months([...twelve.slice(0, 11), 81_000]) });
    expect(figures.progress).toBeCloseTo(1.35, 5);
    expect(figures.toGo).toBe(0);
    expect(figures.beatenBy).toBe(21_000);
    expect(figures.daysLeft).toBe(1);
  });

  it("meets the target exactly with nothing to go and nothing beaten", () => {
    const figures = thisMonth({ today: "2028-02-01", monthly_target: 60_000, months: months([...twelve.slice(0, 11), 60_000], "2028-02") });
    expect(figures.progress).toBe(1);
    expect(figures.toGo).toBe(0);
    expect(figures.beatenBy).toBe(0);
    expect(figures.daysLeft).toBe(29);
  });

  it("names the month", () => {
    expect(scoreboardTitle("2026-12-09")).toBe("Revenue won in December");
  });
});

describe("the months (DSH-3)", () => {
  const points = monthPoints(months(twelve), 60_000);

  it("labels each month, oldest first, with this month last", () => {
    expect(points.map((p) => p.short)).toEqual(["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]);
    expect(points[11].long).toBe("December 2026");
    expect(points.map((p) => p.current)).toEqual([...Array(11).fill(false), true]);
  });

  it("marks the months that met the target, counting a month exactly on it", () => {
    const met = monthPoints(months([60_000, 59_999, 60_001]), 60_000).map((p) => p.met);
    expect(met).toEqual([true, false, true]);
    expect(points.filter((p) => p.met).map((p) => p.short)).toEqual(["Jan", "Mar", "May", "Jul", "Aug", "Sep", "Nov"]);
  });

  it("marks this month 'so far', joined to last month by its own line", () => {
    expect(points.map((p) => p.line)).toEqual([...twelve.slice(0, 11), null]);
    expect(points.map((p) => p.soFar)).toEqual([...Array(10).fill(null), 72_000, 41_500]);
    expect(monthTitle(points[11])).toBe("December 2026 so far");
    expect(monthTitle(points[10])).toBe("November 2026");
  });

  it("says how each month did against the target", () => {
    expect(verdict(points[8], 60_000)).toEqual({ text: "Beat the target by", amount: 52_000 });
    expect(verdict(points[5], 60_000)).toEqual({ text: "Missed the target by", amount: 30_000 });
    expect(verdict(points[11], 60_000)).toEqual({ text: "Still to go", amount: 18_500 });
  });

  it("follows a changed target (DSH-8)", () => {
    const higher = monthPoints(months(twelve), 80_000);
    expect(higher.filter((p) => p.met).map((p) => p.short)).toEqual(["May", "Sep"]);
  });

  it("labels the best month", () => {
    expect(bestMonth(points)).toBe(8);
    expect(bestMonth(monthPoints(months([0, 0, 0]), 60_000))).toBeNull();
  });

  it("crosses a year", () => {
    expect(monthPoints(months([1, 2, 3], "2027-01"), 60_000).map((p) => p.long)).toEqual(["November 2026", "December 2026", "January 2027"]);
  });
});

describe("axis ticks", () => {
  it("rounds to clean steps that reach the highest figure", () => {
    expect(niceTicks(112_000)).toEqual([0, 30_000, 60_000, 90_000, 120_000]);
    expect(niceTicks(60_000)).toEqual([0, 15_000, 30_000, 45_000, 60_000]);
    expect(niceTicks(1_234_000)).toEqual([0, 400_000, 800_000, 1_200_000, 1_600_000]);
    expect(niceTicks(0)).toEqual([0, 1]);
  });

  it("always reaches the target, so its line shows", () => {
    const low = monthPoints(months([5_000, 8_000]), 80_000);
    expect(revenueTicks(low, 80_000).at(-1)).toBeGreaterThanOrEqual(80_000);
  });

  it("counts whole deals", () => {
    expect(countTicks(monthPoints(months(twelve), 60_000))).toEqual([0, 1]);
    const many = monthPoints(months([1]), 1).map((p) => ({ ...p, won: 3, lost: 2 }));
    expect(countTicks(many)).toEqual([0, 1, 2, 3]);
    const lots = monthPoints(months([1]), 1).map((p) => ({ ...p, won: 23 }));
    expect(countTicks(lots)).toEqual([0, 6, 12, 18, 24]);
  });
});

describe("the open pipeline by stage (DSH-4)", () => {
  const shape = pipelineShape({
    deal_count: 21,
    value: 1_032_000,
    expected_value: 468_075,
    by_stage: [
      { stage: "new", deal_count: 5, value: 182_000, expected_value: 18_200 },
      { stage: "qualified", deal_count: 6, value: 241_000, expected_value: 60_250 },
      { stage: "proposal", deal_count: 5, value: 268_500, expected_value: 134_250 },
      { stage: "negotiation", deal_count: 5, value: 340_500, expected_value: 255_375 },
    ],
  });

  it("splits the bar by each stage's share of the open value", () => {
    expect(shape.stages.map((s) => s.valueShare.toFixed(3))).toEqual(["0.176", "0.234", "0.260", "0.330"]);
    expect(shape.stages.reduce((sum, s) => sum + s.valueShare, 0)).toBeCloseTo(1, 10);
  });

  it("draws the expected revenue on the same scale", () => {
    expect(shape.expectedOfValue).toBeCloseTo(0.4536, 4);
    expect(shape.stages[3].expectedShare).toBeCloseTo(255_375 / 1_032_000, 10);
    expect(shape.stages.reduce((sum, s) => sum + s.expectedShare, 0)).toBeCloseTo(shape.expectedOfValue, 10);
  });

  it("draws nothing with no open deals", () => {
    const empty = pipelineShape({ deal_count: 0, value: 0, expected_value: 0, by_stage: [{ stage: "new", deal_count: 0, value: 0, expected_value: 0 }] });
    expect(empty.expectedOfValue).toBe(0);
    expect(empty.stages[0].valueShare).toBe(0);
  });
});

describe("the sales funnel (DSH-5)", () => {
  it("gives each step its share of New's value", () => {
    const shape = funnelShape({
      stages: [
        { stage: "new", deal_count: 45, value: 2_063_500 },
        { stage: "qualified", deal_count: 38, value: 1_840_500 },
        { stage: "won", deal_count: 16, value: 719_500 },
      ],
      lost: { deal_count: 8, value: 312_000 },
    });
    expect(shape.steps.map((s) => Math.round(s.ofNew * 100))).toEqual([100, 89, 35]);
    expect(shape.lost).toEqual({ deal_count: 8, value: 312_000 });
  });

  it("has no shares when nothing reached New", () => {
    const shape = funnelShape({ stages: [{ stage: "new", deal_count: 0, value: 0 }], lost: { deal_count: 0, value: 0 } });
    expect(shape.steps[0].ofNew).toBe(0);
  });
});
