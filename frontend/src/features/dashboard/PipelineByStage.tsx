import { Panel, PanelHeader } from "@/components/Panel";
import { Tip } from "@/components/ui/tooltip";
import { money, percent, plural } from "@/lib/format";
import { STAGE_COLORS, STAGE_NAMES } from "@/lib/stages";
import { cn } from "@/lib/utils";
import type { PipelineShape, StageShare } from "./shape";

function SegmentTip({ part, expected }: { part: StageShare; expected: boolean }) {
  return (
    <span className="flex flex-col gap-0.5">
      <b className="font-semibold">{STAGE_NAMES[part.stage]}</b>
      <span>{plural(part.count, "open deal")}</span>
      {expected ? (
        <span>
          Expected <span className="num">{money(part.expected)}</span>
        </span>
      ) : (
        <span>
          Value <span className="num">{money(part.value)}</span>, {percent(part.valueShare * 100)} of the open value
        </span>
      )}
    </span>
  );
}

/** One bar, split into the open stages; a part at zero draws nothing. */
function Segments({ parts, expected, label }: { parts: StageShare[]; expected: boolean; label: string }) {
  const shown = parts.filter((p) => (expected ? p.expected : p.value) > 0);
  return (
    <div role="img" aria-label={label} className={cn("flex gap-[3px]", expected ? "h-4" : "h-10")}>
      {shown.map((part, index) => (
        <Tip key={part.stage} label={<SegmentTip part={part} expected={expected} />}>
          <span
            data-stage={part.stage}
            className={cn(
              "block min-w-[3px] transition-[filter] duration-150 hover:brightness-95",
              index === 0 && (expected ? "rounded-l-[6px]" : "rounded-l-[10px]"),
              index === shown.length - 1 && (expected ? "rounded-r-[6px]" : "rounded-r-[10px]"),
            )}
            style={{ flex: `${expected ? part.expected : part.value} 1 0`, background: STAGE_COLORS[part.stage].chart }}
          />
        </Tip>
      ))}
    </div>
  );
}

/**
 * The open pipeline by stage (DSH-4): one bar split by each stage's value, a
 * thinner one under it for the expected revenue on the same scale, then each
 * stage's figures.
 */
export function PipelineByStage({ pipeline }: { pipeline: PipelineShape }) {
  const valueLabel = pipeline.stages.map((s) => `${STAGE_NAMES[s.stage]} ${money(s.value)}`).join(", ");
  const expectedLabel = pipeline.stages.map((s) => `${STAGE_NAMES[s.stage]} ${money(s.expected)}`).join(", ");
  return (
    <Panel aria-labelledby="pipeline-by-stage" className="col-span-12">
      <PanelHeader id="pipeline-by-stage" title="Open pipeline by stage" sub="Each stage's share of the open value, and below it what's expected to close" />
      <p className="mt-1 mb-2 flex justify-between text-[13px] text-ink-muted">
        <span>Open value</span>
        <b className="num font-semibold text-ink">{money(pipeline.value)} USD</b>
      </p>
      {pipeline.value > 0 ? (
        <Segments parts={pipeline.stages} expected={false} label={`Open value by stage: ${valueLabel}`} />
      ) : (
        <div className="h-10 rounded-[10px] bg-page" />
      )}
      <p className="mt-3.5 mb-2 flex justify-between text-[13px] text-ink-muted">
        <span>Expected revenue</span>
        <b className="num font-semibold text-ink">{money(pipeline.expected)} USD</b>
      </p>
      <div style={{ width: `${pipeline.expectedOfValue * 100}%` }}>
        <Segments parts={pipeline.stages} expected label={`Expected revenue by stage: ${expectedLabel}`} />
      </div>
      <ul className="mt-[18px] flex gap-[3px]">
        {pipeline.stages.map((part) => (
          <li key={part.stage} className="min-w-0 pr-3" style={{ flex: `${Math.max(part.valueShare, 0.16)} 1 0` }}>
            <p className="flex items-center gap-2 font-semibold whitespace-nowrap">
              <i aria-hidden="true" className="size-2.5 flex-none rounded-full" style={{ background: STAGE_COLORS[part.stage].chart }} />
              {STAGE_NAMES[part.stage]}
              <span className="text-[12px] font-normal text-ink-muted">{plural(part.count, "deal")}</span>
            </p>
            <p className="num mt-1 text-[16px] font-semibold">{money(part.value)}</p>
            <p className="mt-0.5 text-[12px] text-ink-muted">
              Expected <span className="num">{money(part.expected)}</span>
            </p>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
