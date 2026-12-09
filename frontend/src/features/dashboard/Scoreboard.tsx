import { Pencil } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { money, percent } from "@/lib/format";
import { EditTargetDialog } from "./EditTargetDialog";
import { RevenueChart } from "./RevenueChart";
import type { MonthPoint, ThisMonth } from "./shape";

const RADIUS = 62;
const AROUND = 2 * Math.PI * RADIUS;

/** Progress toward the target as a ring, full once it's met, with the percentage in its middle. */
function TargetRing({ progress }: { progress: number }) {
  const filled = Math.min(Math.max(progress, 0), 1) * AROUND;
  return (
    <div className="relative size-[148px] flex-none">
      <svg width="148" height="148" viewBox="0 0 148 148" className="-rotate-90" aria-hidden="true">
        <circle cx="74" cy="74" r={RADIUS} fill="none" stroke="rgba(205, 216, 219, 0.16)" strokeWidth="14" />
        {filled > 0 && (
          <circle cx="74" cy="74" r={RADIUS} fill="none" stroke="#06D6A0" strokeWidth="14" strokeLinecap="round" strokeDasharray={`${filled} ${AROUND}`} />
        )}
      </svg>
      <p className="absolute inset-0 grid place-content-center text-center">
        <span className="num text-[28px] leading-8 font-semibold">{percent(progress * 100)}</span>
        <span className="text-[12px] text-on-dark-muted">of target</span>
      </p>
    </div>
  );
}

function SmallFigure({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-card bg-sea-mist/8 px-3.5 py-3">
      <dt className="text-[12px] text-on-dark-muted">{label}</dt>
      <dd className="num mt-0.5 text-[20px] leading-7 font-semibold">{value}</dd>
    </div>
  );
}

/**
 * The dashboard's one bold element (spec 2.8): this month against the target
 * on the left (DSH-2), the 12 months' revenue on the right (DSH-3).
 */
export function Scoreboard({ title, month, points }: { title: string; month: ThisMonth; points: MonthPoint[] }) {
  const [editing, setEditing] = useState(false);
  const beaten = month.beatenBy > 0;
  return (
    <section
      aria-label="This month and revenue by month"
      className="col-span-12 grid grid-cols-[360px_minmax(0,1fr)] gap-11 rounded-score bg-ink px-8 pt-7 pb-[22px] text-white max-[1279px]:grid-cols-[320px_minmax(0,1fr)] max-[1279px]:gap-8"
    >
      <div>
        <h2 className="text-[16px] leading-[22px] font-semibold">{title}</h2>
        <div className="mt-[22px] flex items-center gap-[22px]">
          <TargetRing progress={month.progress} />
          <div className="min-w-0">
            <p className="num text-[36px] leading-none font-semibold tracking-[-0.03em] whitespace-nowrap">
              {money(month.revenue)}
              <span className="ml-1.5 font-sans text-[13px] font-semibold tracking-normal text-on-dark-muted">USD</span>
            </p>
            <p className="mt-2 text-[14px] text-sea-mist">
              of the <span className="num">{money(month.target)}</span> monthly target
            </p>
          </div>
        </div>
        <dl aria-label="This month" className="mt-6 grid grid-cols-2 gap-3">
          {beaten ? <SmallFigure label="Target beaten by" value={money(month.beatenBy)} /> : <SmallFigure label="Still to go" value={money(month.toGo)} />}
          <SmallFigure label="Days left" value={String(month.daysLeft)} />
        </dl>
        <Button variant="dark" size="sm" className="mt-4" onClick={() => setEditing(true)}>
          <Pencil size={14} aria-hidden="true" />
          Edit target
        </Button>
        <EditTargetDialog open={editing} target={month.target} onClose={() => setEditing(false)} />
      </div>
      <div className="min-w-0">
        <div className="mb-1.5 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-[16px] leading-[22px] font-semibold">Revenue won by month</h2>
            <p className="mt-0.5 text-[13px] text-on-dark-muted">The last 12 months. A filled point met the target.</p>
          </div>
          <ul aria-label="Key" className="flex flex-none gap-4 text-[13px] text-on-dark-muted">
            <li className="inline-flex items-center gap-1.5">
              <i aria-hidden="true" className="h-[3px] w-[18px] rounded-[2px] bg-sea-green" />
              Revenue won
            </li>
            <li className="inline-flex items-center gap-1.5">
              <i aria-hidden="true" className="w-[18px] border-t-2 border-dashed border-sea-mist" />
              Monthly target
            </li>
          </ul>
        </div>
        <figure aria-label="Revenue won by month for the last 12 months, against the monthly target">
          <RevenueChart points={points} target={month.target} />
        </figure>
      </div>
    </section>
  );
}
