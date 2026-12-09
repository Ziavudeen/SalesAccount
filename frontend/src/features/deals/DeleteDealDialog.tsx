import { toast } from "sonner";
import { failureMessage } from "@/api/client";
import { useDealDeleteImpact, useDeleteDeal } from "@/api/deals";
import type { Ref } from "@/api/types";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { dealDeleteCopy } from "@/lib/deleteCopy";

/** Asks before deleting a deal, with the number of its activities (DEL-5). */
export function DeleteDealDialog({ deal, onClose, onDeleted }: { deal: Ref | null; onClose: () => void; onDeleted?: () => void }) {
  const open = deal !== null;
  const id = deal?.id ?? 0;
  const impact = useDealDeleteImpact(id, open);
  const remove = useDeleteDeal();
  const copy = deal && impact.data ? dealDeleteCopy(deal.name, impact.data) : null;

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => !next && onClose()}
      loading={impact.isPending}
      title={copy?.title ?? `Delete ${deal?.name ?? "this deal"}?`}
      description={copy?.description ?? failureMessage(impact.error, "check what deleting it would change")}
      confirmLabel={copy?.confirmLabel}
      onConfirm={async () => {
        try {
          await remove.mutateAsync(id);
        } catch (error) {
          toast.error(failureMessage(error, "delete the deal"));
          throw error;
        }
        toast.success("Deal deleted.");
        onDeleted?.();
      }}
    />
  );
}
