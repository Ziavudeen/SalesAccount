import { useNavigate } from "react-router";
import { toast } from "sonner";
import { failureMessage } from "@/api/client";
import { useDeleteOrganization, useOrganizationDeleteImpact } from "@/api/organizations";
import type { Ref } from "@/api/types";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { organizationDeleteCopy } from "@/lib/deleteCopy";

/**
 * Asks before deleting an organization (DEL-1). One with deals can't be
 * deleted yet, and the dialog offers its page, where they're listed (DEL-2).
 */
export function DeleteOrganizationDialog({
  organization,
  onClose,
  onDeleted,
}: {
  organization: Ref | null;
  onClose: () => void;
  onDeleted?: () => void;
}) {
  const open = organization !== null;
  const id = organization?.id ?? 0;
  const impact = useOrganizationDeleteImpact(id, open);
  const remove = useDeleteOrganization();
  const navigate = useNavigate();
  const copy = organization && impact.data ? organizationDeleteCopy(organization.name, impact.data) : null;

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => !next && onClose()}
      loading={impact.isPending}
      title={copy?.title ?? `Delete ${organization?.name ?? "this organization"}?`}
      description={copy?.description ?? failureMessage(impact.error, "check what deleting it would change")}
      confirmLabel={copy?.confirmLabel}
      alternative={
        copy && !copy.confirmLabel
          ? {
              label: "View its deals",
              onSelect: () => {
                onClose();
                void navigate(`/organizations/${id}#deals`);
              },
            }
          : undefined
      }
      onConfirm={async () => {
        try {
          await remove.mutateAsync(id);
        } catch (error) {
          toast.error(failureMessage(error, "delete the organization"));
          throw error;
        }
        toast.success("Organization deleted.");
        onDeleted?.();
      }}
    />
  );
}
