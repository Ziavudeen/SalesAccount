import type { BaseTickContentProps } from "recharts";

/**
 * An axis label as a plain <text>, where Recharts puts its own: under the X
 * axis (anchored at its top) and beside the Y axis (anchored at its middle).
 * Recharts' own label component measures every word so it could wrap the
 * label, which these short labels never need, and that took a large part of
 * the time to draw the dashboard's charts (PERF-1).
 */
export function axisTick(fill: string) {
  return function AxisTick({ x, y, payload, index, textAnchor, verticalAnchor, tickFormatter, className }: BaseTickContentProps) {
    return (
      <text x={x} y={y} dy={verticalAnchor === "middle" ? "0.355em" : "0.71em"} textAnchor={textAnchor} fill={fill} fontFamily="var(--font-mono)" fontSize={11} className={className}>
        {tickFormatter ? tickFormatter(payload.value, index) : String(payload.value)}
      </text>
    );
  };
}
