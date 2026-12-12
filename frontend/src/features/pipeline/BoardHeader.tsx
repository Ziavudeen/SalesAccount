import { Plus } from "lucide-react";
import { memo } from "react";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import type { Figures } from "@/lib/board";
import { count, money } from "@/lib/format";

function Chip({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-card bg-panel px-3.5 py-2 shadow-panel">
      <dt className="text-[12px] leading-4 text-ink-muted">{label}</dt>
      <dd className="num text-[16px] leading-[22px] font-semibold">{value}</dd>
    </div>
  );
}

/** The title, the open deals' three figures (BRD-6) and "Add deal". */
export const BoardHeader = memo(function BoardHeader({ figures, onAdd }: { figures: Figures; onAdd: () => void }) {
  return (
    <PageHeader
      title="Pipeline"
      actions={
        <>
          <dl aria-label="Open deals" className="flex gap-2.5">
            <Chip label="Open deals" value={count(figures.count)} />
            <Chip label="Open value (USD)" value={money(figures.value)} />
            <Chip label="Expected revenue (USD)" value={money(figures.expected)} />
          </dl>
          <Button onClick={onAdd} className="ml-3.5 self-end">
            <Plus size={16} strokeWidth={2.2} aria-hidden="true" />
            Add deal
          </Button>
        </>
      }
    />
  );
});
