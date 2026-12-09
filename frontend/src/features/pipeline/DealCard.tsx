import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Calendar } from "lucide-react";
import { createContext, memo, useContext, type KeyboardEvent } from "react";
import { useNavigate } from "react-router";
import type { Deal } from "@/api/types";
import { LateBadge } from "@/components/badges";
import { isLate, type Day } from "@/lib/dates";
import { initials, money, shortDate } from "@/lib/format";
import { STAGE_COLORS } from "@/lib/stages";
import { cn } from "@/lib/utils";

type CardProps = { deal: Deal; today: Day; lifted?: boolean; faded?: boolean };

/**
 * A deal on the board (BRD-2): organization, name, value, probability, the
 * main contact's initials and the close date, with "Late" when it's late.
 * Memoized, so a move redraws only the cards it changed (spec 2.11).
 */
export const DealCardBody = memo(function DealCardBody({ deal, today, lifted = false, faded = false }: CardProps) {
  const late = isLate(deal.stage, deal.close_date, today);
  const colors = STAGE_COLORS[deal.stage];
  return (
    <div
      className={cn(
        "rounded-card bg-panel px-3.5 py-3 shadow-panel",
        lifted && "rotate-3 cursor-grabbing shadow-lift",
        faded && "opacity-35 shadow-none",
      )}
    >
      <p className="truncate text-[12px] leading-4 text-ink-muted">{deal.organization.name}</p>
      <h3 className="mt-0.5 line-clamp-2 text-[14px] leading-[19px] font-semibold break-words">{deal.name}</h3>
      <div className="mt-2.5 flex items-center gap-2">
        <span className="num text-[14px] font-semibold">{money(deal.value)}</span>
        <span
          className="num rounded-[6px] px-1.5 py-0.5 text-[11px] leading-4 font-semibold"
          style={{ background: colors.tint, color: colors.strong }}
        >
          {deal.probability}%
        </span>
        {deal.contact && (
          <span
            title={deal.contact.name}
            className="ml-auto grid size-[26px] flex-none place-items-center rounded-full bg-page text-[11px] font-semibold"
          >
            <span aria-hidden="true">{initials(deal.contact.name)}</span>
            <span className="sr-only">Main contact {deal.contact.name}</span>
          </span>
        )}
      </div>
      <div className="mt-2.5 flex min-h-5 items-center gap-2">
        <span className={cn("num inline-flex items-center gap-1.5 text-[12px]", late ? "font-semibold text-raspberry-strong" : "text-ink-muted")}>
          <Calendar size={13} aria-hidden="true" />
          {shortDate(deal.close_date, today)}
        </span>
        {late && <LateBadge className="ml-auto" />}
      </div>
    </div>
  );
});

/** The height of the card being dragged, for the "Drop here" gap that takes its place. */
export const GapHeight = createContext(108);

/**
 * A card in its column: dragged with the pointer or the keyboard (BRD-3,
 * BRD-10), opened with a click or Enter (BRD-9). While it's dragged, its place
 * shows as the dashed "Drop here" gap.
 */
export function SortableDealCard({ deal, today }: { deal: Deal; today: Day }) {
  const gapHeight = useContext(GapHeight);
  const navigate = useNavigate();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: deal.id });
  const style = { transform: CSS.Translate.toString(transform), transition };

  if (isDragging) {
    return (
      <div
        ref={setNodeRef}
        style={{ ...style, height: gapHeight }}
        className="grid place-items-center rounded-card bg-cerulean/7 text-[13px] font-medium text-cerulean-strong outline-2 -outline-offset-2 outline-cerulean-strong/55 outline-dashed"
      >
        Drop here
      </div>
    );
  }

  const open = () => void navigate(`/deals/${deal.id}`);
  return (
    <div ref={setNodeRef} style={style}>
      <div
        {...attributes}
        {...listeners}
        aria-roledescription="movable deal"
        aria-label={`${deal.name}, ${deal.organization.name}`}
        data-deal-id={deal.id}
        onClick={open}
        onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
          listeners?.onKeyDown?.(event);
          if (event.key === "Enter" && !event.defaultPrevented) open();
        }}
        className="cursor-pointer touch-none rounded-card outline-offset-2 focus-visible:outline-2 focus-visible:outline-cerulean"
      >
        <DealCardBody deal={deal} today={today} />
      </div>
    </div>
  );
}
