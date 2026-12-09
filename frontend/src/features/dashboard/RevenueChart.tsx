import { Area, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis, type DotItemDotProps } from "recharts";
import { money, moneyShort, plural } from "@/lib/format";
import { ChartTip } from "./ChartTip";
import { bestMonth, monthTitle, revenueTicks, verdict, type MonthPoint } from "./shape";

// Spec 2.9, on the scoreboard: the line in Sea Green on Midnight, the target
// dashed in Sea Mist, axes in on-dark-muted and grid lines in dark-grid.
const LINE = "#06D6A0";
const SURFACE = "#073B4C";
const TARGET = "#CDD8DB";
const AXIS = "#A9BFC6";
const GRID = "#22566A";

const HEIGHT = 300;

/**
 * Revenue won by month (DSH-3): one line over the 12 months, the target as a
 * labelled dashed line, filled points for the months that met it and hollow
 * ones for those that didn't, and this month joined by a dotted line and
 * labelled "so far".
 */
export function RevenueChart({ points, target }: { points: MonthPoint[]; target: number }) {
  const ticks = revenueTicks(points, target);
  const best = bestMonth(points);
  const last = points.length - 1;

  function point(props: DotItemDotProps, show: (index: number) => boolean) {
    const { cx, cy, index } = props;
    if (!show(index) || cx === undefined || cy === undefined) return null;
    const p = points[index];
    const labelBest = index === best && !p.current;
    const low = cy > HEIGHT - 90;
    return (
      <g key={`point-${index}`}>
        {p.met ? (
          <>
            <circle cx={cx} cy={cy} r={7} fill={SURFACE} />
            <circle cx={cx} cy={cy} r={5} fill={LINE} />
          </>
        ) : (
          <circle cx={cx} cy={cy} r={5} fill={SURFACE} stroke={LINE} strokeWidth={2} />
        )}
        {labelBest && (
          <text x={cx} y={cy - 14} textAnchor="middle" className="num" fill="#FFFFFF" fontSize={12} fontWeight={600}>
            {money(p.revenue)}
          </text>
        )}
        {p.current && (
          // Under the point, or over it when it's near the bottom of the plot.
          <>
            <text x={cx} y={cy + (low ? -28 : 24)} textAnchor="middle" className="num" fill="#FFFFFF" fontSize={12} fontWeight={600}>
              {money(p.revenue)}
            </text>
            <text x={cx} y={cy + (low ? -14 : 38)} textAnchor="middle" fill={AXIS} fontSize={11}>
              so far
            </text>
          </>
        )}
      </g>
    );
  }

  return (
    <div className="h-[300px] [&_.recharts-surface]:overflow-visible">
      <ResponsiveContainer width="100%" height={HEIGHT}>
        <ComposedChart data={points} margin={{ top: 24, right: 64, bottom: 4, left: 0 }}>
          <defs>
            <linearGradient id="revenue-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={LINE} stopOpacity={0.28} />
              <stop offset="100%" stopColor={LINE} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="short" padding={{ left: 22, right: 22 }} tick={{ fill: AXIS, fontSize: 12 }} axisLine={false} tickLine={false} tickMargin={10} />
          <YAxis
            ticks={ticks}
            domain={[0, ticks[ticks.length - 1]]}
            tickFormatter={moneyShort}
            tick={{ fill: AXIS, fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            width={52}
          />
          <Area dataKey="revenue" fill="url(#revenue-fill)" stroke="none" isAnimationActive={false} activeDot={false} />
          <ReferenceLine
            y={target}
            stroke={TARGET}
            strokeWidth={1.5}
            strokeDasharray="6 5"
            label={({ viewBox }: { viewBox?: { x?: number; y?: number; width?: number } }) => {
              const x = (viewBox?.x ?? 0) + (viewBox?.width ?? 0) + 10;
              const y = viewBox?.y ?? 0;
              return (
                <g>
                  <text x={x} y={y - 3} fill="#FFFFFF" fontSize={12} fontWeight={600}>
                    Target
                  </text>
                  <text x={x} y={y + 12} fill={AXIS} fontSize={12}>
                    {moneyShort(target)}
                  </text>
                </g>
              );
            }}
          />
          <Line
            dataKey="line"
            stroke={LINE}
            strokeWidth={2.5}
            strokeLinejoin="round"
            strokeLinecap="round"
            dot={(props: DotItemDotProps) => point(props, (index) => index < last)}
            activeDot={false}
            isAnimationActive={false}
            tooltipType="none"
          />
          <Line
            dataKey="soFar"
            stroke={LINE}
            strokeWidth={2.5}
            strokeDasharray="1 6"
            strokeLinecap="round"
            dot={(props: DotItemDotProps) => point(props, (index) => index === last)}
            activeDot={false}
            isAnimationActive={false}
            tooltipType="none"
          />
          <Tooltip
            cursor={{ stroke: AXIS, strokeOpacity: 0.5 }}
            isAnimationActive={false}
            content={({ active, payload }) => {
              const p = active ? (payload?.[0]?.payload as MonthPoint | undefined) : undefined;
              if (!p) return null;
              const result = verdict(p, target);
              return (
                <ChartTip
                  title={monthTitle(p)}
                  rows={[
                    { label: "Revenue won", value: money(p.revenue) },
                    { label: "Deals won", value: plural(p.won, "deal") },
                    { label: result.text, value: money(result.amount) },
                  ]}
                />
              );
            }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
