import { Money } from "@/components/Money";
import { StatTile } from "@/components/StatTile";
import { count, money, percent, plural } from "@/lib/format";
import type { PipelineShape, ThisMonth } from "./shape";

/** Deals won this month, the open pipeline and the expected revenue (spec 2.8, DSH-2, DSH-4). */
export function FigurePanels({ month, pipeline }: { month: ThisMonth; pipeline: PipelineShape }) {
  return (
    <>
      <StatTile
        className="col-span-4"
        label="Deals won this month"
        value={count(month.won)}
        sub={
          <>
            Worth <span className="num">{money(month.revenue)}</span> USD
          </>
        }
      />
      <StatTile className="col-span-4" label="Open pipeline" value={<Money amount={pipeline.value} usd />} sub={plural(pipeline.count, "open deal")} />
      <StatTile
        className="col-span-4"
        label="Expected revenue"
        value={<Money amount={pipeline.expected} usd />}
        sub={`${percent(pipeline.expectedOfValue * 100)} of the open value, at each stage's probability`}
      />
    </>
  );
}
