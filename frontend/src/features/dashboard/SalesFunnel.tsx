import { Panel, PanelHeader } from "@/components/Panel";
import { Tip } from "@/components/ui/tooltip";
import { money, percent, plural } from "@/lib/format";
import { STAGE_COLORS, STAGE_NAMES } from "@/lib/stages";
import type { FunnelShape } from "./shape";

/**
 * The sales funnel (DSH-5, Concern 2): a bar for each step from New to Won,
 * centred so they narrow, with the deals, the value and the share of New's
 * value that reached it. Lost is under it.
 */
export function SalesFunnel({ steps, lost }: { steps: FunnelShape[]; lost: { deal_count: number; value: number } }) {
  return (
    <Panel aria-labelledby="sales-funnel" className="col-span-6">
      <PanelHeader id="sales-funnel" title="Sales funnel" sub="Deals open or closed in the last 12 months, by the furthest stage they reached" />
      <ol aria-label="Steps" className="flex flex-col gap-1">
        {steps.map((step) => (
          <li key={step.stage} data-stage={step.stage} className="grid grid-cols-[120px_minmax(0,1fr)_120px] items-center gap-3.5">
            <div>
              <p className="font-semibold">{STAGE_NAMES[step.stage]}</p>
              <p className="text-[12px] text-ink-muted">{plural(step.count, "deal")}</p>
            </div>
            <div className="flex justify-center">
              {step.ofNew > 0 && (
                <Tip
                  label={
                    <span className="flex flex-col gap-0.5">
                      <b className="font-semibold">Reached {STAGE_NAMES[step.stage]}</b>
                      <span>
                        {plural(step.count, "deal")}, <span className="num">{money(step.value)}</span>
                      </span>
                      <span>{percent(step.ofNew * 100)} of New's value</span>
                    </span>
                  }
                >
                  <span
                    aria-hidden="true"
                    className="block h-[38px] min-w-1 rounded-[6px] transition-[filter] duration-150 hover:brightness-95"
                    style={{ width: `${step.ofNew * 100}%`, background: STAGE_COLORS[step.stage].chart }}
                  />
                </Tip>
              )}
            </div>
            <div className="text-right">
              <p className="num text-[13px] font-semibold">{money(step.value)}</p>
              <p className="text-[12px] text-ink-muted">{percent(step.ofNew * 100)} of New</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-[18px] flex items-center gap-2 text-[14px] text-ink-muted">
        <i aria-hidden="true" className="size-2.5 rounded-[3px]" style={{ background: STAGE_COLORS.lost.chart }} />
        Lost along the way: {plural(lost.deal_count, "deal")}
        <b className="num ml-auto text-[13px] font-semibold text-ink">{money(lost.value)}</b>
      </p>
    </Panel>
  );
}
