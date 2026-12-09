import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { ApiError } from "@/api/client";
import { useDeal } from "@/api/deals";
import type { Deal } from "@/api/types";
import { LateBadge, StageBadge } from "@/components/badges";
import { ErrorState } from "@/components/ErrorState";
import { refLink } from "@/components/links";
import { Money } from "@/components/Money";
import { RecordNotFound } from "@/components/NotFound";
import { PageHeader } from "@/components/PageHeader";
import { Panel } from "@/components/Panel";
import { PagePlaceholder } from "@/components/Placeholders";
import { Figure } from "@/components/StatTile";
import { Button } from "@/components/ui/button";
import { useDocumentTitle } from "@/components/useDocumentTitle";
import { useRecordId } from "@/components/useRecordId";
import { TimelinePanel } from "@/features/activities/TimelinePanel";
import { isLate, todayDay } from "@/lib/dates";
import { expectedRevenue, percent, shortDate } from "@/lib/format";
import { isOpen, STAGES, STAGE_COLORS, STAGE_NAMES, type Stage } from "@/lib/stages";
import { cn } from "@/lib/utils";
import { DealForm } from "./DealForm";
import { DeleteDealDialog } from "./DeleteDealDialog";

export function DealPage() {
  const id = useRecordId();
  const deal = useDeal(id ?? 0, id !== null);
  useDocumentTitle(deal.data?.name ?? "Deal");

  if (id === null || (deal.error instanceof ApiError && deal.error.isNotFound)) {
    return <RecordNotFound noun="deal" tablePath="/deals" tableName="deals" />;
  }
  if (deal.isPending) return <PagePlaceholder />;
  if (deal.isError) return <ErrorState what="the deal" onRetry={() => void deal.refetch()} />;
  return <DealView deal={deal.data} />;
}

/** The six stages with the deal's own marked, for display only (spec 2.8). */
function StageRow({ stage }: { stage: Stage }) {
  return (
    <ol aria-label="Stages" className="flex flex-wrap gap-1.5">
      {STAGES.map((option) => {
        const current = option === stage;
        return (
          <li
            key={option}
            aria-current={current ? "step" : undefined}
            className={cn(
              "flex h-8 flex-auto items-center justify-center gap-1.5 rounded-full px-2.5 text-[12px] font-semibold whitespace-nowrap",
              current ? STAGE_COLORS[option].badge : "bg-page text-ink-muted",
            )}
          >
            {!current && <span aria-hidden="true" className="size-1.5 flex-none rounded-full" style={{ background: STAGE_COLORS[option].mark }} />}
            <span>{STAGE_NAMES[option]}</span>
          </li>
        );
      })}
    </ol>
  );
}

function DealView({ deal }: { deal: Deal }) {
  const navigate = useNavigate();
  const today = todayDay();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const late = isLate(deal.stage, deal.close_date, today);
  const ref = { id: deal.id, name: deal.name };

  return (
    <>
      <PageHeader
        title={deal.name}
        badges={
          <>
            <StageBadge stage={deal.stage} />
            {late && <LateBadge />}
          </>
        }
        actions={
          <>
            <Button variant="panel" onClick={() => setEditing(true)}>
              <Pencil size={16} aria-hidden="true" />
              Edit
            </Button>
            <Button variant="danger" onClick={() => setDeleting(true)}>
              <Trash2 size={16} aria-hidden="true" />
              Delete
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-12 items-start gap-5">
        <Panel className="col-span-12 flex flex-col gap-6 lg:col-span-5" aria-label="Deal">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-5">
            <Figure label="Value" value={<Money amount={deal.value} />} />
            <Figure label="Probability" value={percent(deal.probability)} />
            <Figure label="Expected revenue" value={<Money amount={expectedRevenue(deal.value, deal.probability)} />} />
            <Figure
              label={isOpen(deal.stage) ? "Expected close date" : "Close date"}
              value={<span className={cn(late && "text-raspberry-strong")}>{shortDate(deal.close_date, today)}</span>}
            />
          </dl>
          <dl className="flex flex-col gap-3 border-t border-line pt-5">
            <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-3">
              <dt className="text-[12px] leading-5 font-semibold text-ink-muted">Organization</dt>
              <dd className="min-w-0">
                <Link to={`/organizations/${deal.organization.id}`} className={refLink}>
                  {deal.organization.name}
                </Link>
              </dd>
            </div>
            <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-3">
              <dt className="text-[12px] leading-5 font-semibold text-ink-muted">Main contact</dt>
              <dd className="min-w-0">
                {deal.contact ? (
                  <Link to={`/contacts/${deal.contact.id}`} className={refLink}>
                    {deal.contact.name}
                  </Link>
                ) : (
                  <span className="text-ink-muted">No main contact</span>
                )}
              </dd>
            </div>
          </dl>
          <div className="border-t border-line pt-5">
            <StageRow stage={deal.stage} />
          </div>
        </Panel>

        <div className="col-span-12 min-w-0 lg:col-span-7">
          <TimelinePanel on={{ kind: "deal", id: deal.id }} />
        </div>
      </div>

      <DealForm open={editing} onOpenChange={setEditing} deal={deal} />
      <DeleteDealDialog deal={deleting ? ref : null} onClose={() => setDeleting(false)} onDeleted={() => void navigate("/deals")} />
    </>
  );
}
