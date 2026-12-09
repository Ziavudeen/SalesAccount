// The dashboard's derived figures and chart data, worked out from the API's
// reply (spec 2.5: "The frontend works out progress, the amount to go and the
// days left"). Charts draw nothing in jsdom, so what they show is tested here.

import { format } from "date-fns";
import type { Dashboard, Funnel, MonthFigures, OpenPipeline } from "@/api/types";
import { daysLeftInMonth, parseDay, type Day } from "@/lib/dates";
import type { OpenStage, Stage } from "@/lib/stages";

/** This month against the target (DSH-2). */
export type ThisMonth = {
  revenue: number;
  won: number;
  target: number;
  /** Revenue over the target: 0.69 is 69%, and it can pass 1. */
  progress: number;
  /** What's still to go, or 0 once the target is met. */
  toGo: number;
  /** By how much the target is beaten, or 0 until it's passed. */
  beatenBy: number;
  daysLeft: number;
};

export function thisMonth(dashboard: Pick<Dashboard, "today" | "monthly_target" | "months">): ThisMonth {
  const month = dashboard.months[dashboard.months.length - 1];
  const target = dashboard.monthly_target;
  const revenue = month?.revenue_won ?? 0;
  return {
    revenue,
    won: month?.deals_won ?? 0,
    target,
    progress: target > 0 ? revenue / target : 0,
    toGo: Math.max(target - revenue, 0),
    beatenBy: Math.max(revenue - target, 0),
    daysLeft: daysLeftInMonth(dashboard.today),
  };
}

/** One month in the charts. */
export type MonthPoint = {
  /** "2026-12". */
  month: string;
  /** "Dec", for the axis. */
  short: string;
  /** "December 2026", for the tooltip. */
  long: string;
  revenue: number;
  won: number;
  lost: number;
  /** Met or beat the target: its point is filled, otherwise hollow. */
  met: boolean;
  /** This month, which isn't over: drawn with a dotted line and "so far". */
  current: boolean;
  /** The revenue on the solid line: every month but this one. */
  line: number | null;
  /** The revenue on the dotted line: last month and this one. */
  soFar: number | null;
};

export function monthPoints(months: readonly MonthFigures[], target: number): MonthPoint[] {
  const last = months.length - 1;
  return months.map((m, index) => {
    const date = parseDay(`${m.month}-01`);
    const current = index === last;
    return {
      month: m.month,
      short: format(date, "MMM"),
      long: format(date, "MMMM yyyy"),
      revenue: m.revenue_won,
      won: m.deals_won,
      lost: m.deals_lost,
      met: m.revenue_won >= target,
      current,
      line: current ? null : m.revenue_won,
      soFar: index >= last - 1 ? m.revenue_won : null,
    };
  });
}

/** A month's line in its tooltip: "Beat the target by $12,000", "Missed it by $4,000", or for this month "$18,500 to go". */
export function verdict(point: Pick<MonthPoint, "revenue" | "current">, target: number): { text: string; amount: number } {
  const difference = point.revenue - target;
  if (difference >= 0) return { text: "Beat the target by", amount: difference };
  if (point.current) return { text: "Still to go", amount: -difference };
  return { text: "Missed the target by", amount: -difference };
}

const NICE_STEPS = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];

/**
 * Round axis ticks from 0 that reach past `max` in about `intervals` steps:
 * 112,000 with 4 gives 0, 30k, 60k, 90k, 120k.
 */
export function niceTicks(max: number, intervals = 4): number[] {
  if (max <= 0) return [0, 1];
  const rough = max / intervals;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = NICE_STEPS.map((s) => s * power).find((s) => s >= rough - 1e-9) ?? 10 * power;
  const top = Math.ceil(max / step - 1e-9) * step;
  const ticks: number[] = [];
  for (let tick = 0; tick <= top + 1e-9; tick += step) ticks.push(Math.round(tick * 1000) / 1000);
  return ticks;
}

/** The revenue chart's ticks, always reaching the target so its line shows. */
export function revenueTicks(points: readonly MonthPoint[], target: number): number[] {
  return niceTicks(Math.max(target, ...points.map((p) => p.revenue)));
}

/** The won and lost chart's ticks: whole deals. */
export function countTicks(points: readonly MonthPoint[]): number[] {
  const max = Math.max(1, ...points.map((p) => Math.max(p.won, p.lost)));
  if (max <= 5) return Array.from({ length: max + 1 }, (_, n) => n);
  return niceTicks(max).map(Math.round);
}

/** The month whose revenue is highest, labelled on the chart (the earliest if tied), or null if nothing was won. */
export function bestMonth(points: readonly MonthPoint[]): number | null {
  let best: number | null = null;
  points.forEach((p, index) => {
    if (p.revenue > 0 && (best === null || p.revenue > points[best].revenue)) best = index;
  });
  return best;
}

/** One open stage in the pipeline visual (DSH-4). */
export type StageShare = {
  stage: OpenStage;
  count: number;
  value: number;
  expected: number;
  /** Its share of the open value: the width of its part of the top bar. */
  valueShare: number;
  /** Its expected revenue on the same scale: the width of its part of the bar under it. */
  expectedShare: number;
};

export type PipelineShape = {
  count: number;
  value: number;
  expected: number;
  /** The expected revenue over the open value: how wide the lower bar is. */
  expectedOfValue: number;
  stages: StageShare[];
};

export function pipelineShape(open: OpenPipeline): PipelineShape {
  const total = open.value;
  return {
    count: open.deal_count,
    value: open.value,
    expected: open.expected_value,
    expectedOfValue: total > 0 ? open.expected_value / total : 0,
    stages: open.by_stage.map((s) => ({
      stage: s.stage as OpenStage,
      count: s.deal_count,
      value: s.value,
      expected: s.expected_value,
      valueShare: total > 0 ? s.value / total : 0,
      expectedShare: total > 0 ? s.expected_value / total : 0,
    })),
  };
}

/** One step of the sales funnel (DSH-5). */
export type FunnelShape = {
  stage: Stage;
  count: number;
  value: number;
  /** The value that reached this step over New's: the bar's width, and "74% of New". */
  ofNew: number;
};

export function funnelShape(funnel: Funnel): { steps: FunnelShape[]; lost: Funnel["lost"] } {
  const first = funnel.stages[0]?.value ?? 0;
  return {
    steps: funnel.stages.map((s) => ({ stage: s.stage, count: s.deal_count, value: s.value, ofNew: first > 0 ? s.value / first : 0 })),
    lost: funnel.lost,
  };
}

/** Today's date as the chart's tooltip says this month: "December 2026 so far". */
export function monthTitle(point: Pick<MonthPoint, "long" | "current">): string {
  return point.current ? `${point.long} so far` : point.long;
}

/** "Revenue won in December". */
export function scoreboardTitle(today: Day): string {
  return `Revenue won in ${format(parseDay(today), "MMMM")}`;
}
