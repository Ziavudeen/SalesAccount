import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Panel, PanelHeader } from "@/components/Panel";
import { plural } from "@/lib/format";
import { STAGE_COLORS } from "@/lib/stages";
import { ChartTip } from "./ChartTip";
import { countTicks, monthTitle, type MonthPoint } from "./shape";

const WON = STAGE_COLORS.won.chart;
const LOST = STAGE_COLORS.lost.chart;
const AXIS = "#4A6B77";
const GRID = "#DDE6E9";

/** Deals won and lost by month (DSH-3): two thin bars a month, 2 px apart, rounded at the top. */
export function WonLostChart({ points }: { points: MonthPoint[] }) {
  const ticks = countTicks(points);
  return (
    <Panel aria-labelledby="won-lost" className="col-span-6">
      <PanelHeader
        id="won-lost"
        title="Deals won and lost"
        sub="By month, the last 12 months"
        actions={
          <ul aria-label="Key" className="flex gap-4 text-[13px] text-ink-muted">
            <li className="inline-flex items-center gap-1.5">
              <i aria-hidden="true" className="size-2.5 rounded-[3px]" style={{ background: WON }} />
              Won
            </li>
            <li className="inline-flex items-center gap-1.5">
              <i aria-hidden="true" className="size-2.5 rounded-[3px]" style={{ background: LOST }} />
              Lost
            </li>
          </ul>
        }
      />
      <figure aria-label="Deals won and lost by month for the last 12 months" className="h-[250px]">
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={points} margin={{ top: 8, right: 8, bottom: 4, left: 0 }} barGap={2} barCategoryGap="30%">
            <CartesianGrid vertical={false} stroke={GRID} />
            <XAxis dataKey="short" tick={{ fill: AXIS, fontSize: 12 }} axisLine={false} tickLine={false} tickMargin={10} />
            <YAxis
              ticks={ticks}
              domain={[0, ticks[ticks.length - 1]]}
              allowDecimals={false}
              tick={{ fill: AXIS, fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              width={32}
            />
            <Bar dataKey="won" name="Won" fill={WON} barSize={10} radius={[4, 4, 0, 0]} isAnimationActive={false} />
            <Bar dataKey="lost" name="Lost" fill={LOST} barSize={10} radius={[4, 4, 0, 0]} isAnimationActive={false} />
            <Tooltip
              cursor={{ fill: "#F0F4F5" }}
              isAnimationActive={false}
              content={({ active, payload }) => {
                const p = active ? (payload?.[0]?.payload as MonthPoint | undefined) : undefined;
                if (!p) return null;
                return (
                  <ChartTip
                    title={monthTitle(p)}
                    rows={[
                      { label: "Won", value: plural(p.won, "deal"), mark: WON },
                      { label: "Lost", value: plural(p.lost, "deal"), mark: LOST },
                    ]}
                  />
                );
              }}
            />
          </BarChart>
        </ResponsiveContainer>
      </figure>
    </Panel>
  );
}
