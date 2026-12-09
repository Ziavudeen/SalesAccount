import { Plus } from "lucide-react";
import { memo } from "react";
import { Tip } from "@/components/ui/tooltip";
import type { Figures } from "@/lib/board";
import { money, percent } from "@/lib/format";
import { isOpen, STAGE_COLORS, STAGE_NAMES, type Stage } from "@/lib/stages";
import { cn } from "@/lib/utils";

/**
 * A column's header (spec 2.8): a rounded panel in the stage's tint, Midnight
 * for Won and Sea Mist for Lost, with the count, the "+" button, the total and
 * the expected revenue, and for an open stage its share of the open value.
 */
export const ColumnHeader = memo(function ColumnHeader({
  stage,
  figures,
  share,
  titleId,
  onAdd,
}: {
  stage: Stage;
  figures: Figures;
  /** The column's share of the open value, from 0 to 1. */
  share: number;
  titleId: string;
  onAdd: (stage: Stage) => void;
}) {
  const colors = STAGE_COLORS[stage];
  const won = stage === "won";
  const open = isOpen(stage);
  return (
    <header
      className={cn("flex-none rounded-column px-3.5 py-3", won ? "bg-ink text-white" : stage === "lost" ? "bg-sea-mist" : "text-ink")}
      style={open ? { background: colors.tint } : undefined}
    >
      <div className="flex items-center gap-2">
        <h2 id={titleId} className="text-[15px] leading-5 font-semibold" style={{ color: won ? undefined : colors.strong }}>
          {STAGE_NAMES[stage]}
        </h2>
        <span className="num text-[13px] font-semibold opacity-80" aria-label={`${figures.count} deals`}>
          {figures.count}
        </span>
        <Tip label={`Add a deal at ${STAGE_NAMES[stage]}`}>
          <button
            type="button"
            aria-label={`Add a deal at ${STAGE_NAMES[stage]}`}
            onClick={() => onAdd(stage)}
            className={cn(
              "ml-auto grid size-[26px] place-items-center rounded-[8px] transition-colors duration-150",
              won ? "bg-white/12 text-sea-mist hover:bg-white/20" : "bg-white/60 text-ink hover:bg-white/90",
            )}
          >
            <Plus size={15} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </Tip>
      </div>
      <p className="num mt-2 text-[17px] leading-6 font-semibold">{money(figures.value)}</p>
      {open ? (
        <>
          <p className="text-[12px] leading-4 text-ink-muted">
            Expected <span className="num">{money(figures.expected)}</span>
          </p>
          <div
            className="mt-2.5 h-[5px] rounded-[3px] bg-white/75"
            role="img"
            aria-label={`${percent(share * 100)} of the open value`}
            title={`${percent(share * 100)} of the open value`}
          >
            <span className="block h-full rounded-[3px]" style={{ width: `${share * 100}%`, background: colors.chart }} />
          </div>
        </>
      ) : (
        <p className={cn("text-[12px] leading-4", won ? "text-sea-mist" : "text-ink-muted")}>Closed in the last 30 days</p>
      )}
    </header>
  );
});
