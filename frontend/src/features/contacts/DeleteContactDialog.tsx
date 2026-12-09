import { toast } from "sonner";
import { failureMessage } from "@/api/client";
import { useContactDeleteImpact, useDeleteContact } from "@/api/contacts";
import type { Ref } from "@/api/types";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { contactDeleteCopy } from "@/lib/deleteCopy";

/** Asks before deleting a contact, with what happens to their activities and deals (DEL-4). */
export function DeleteContactDialog({
  contact,
  onClose,
  onDeleted,
}: {
  contact: Ref | null;
  onClose: () => void;
  onDeleted?: () => void;
}) {
  const open = contact !== null;
  const id = contact?.id ?? 0;
  const impact = useContactDeleteImpact(id, open);
  const remove = useDeleteContact();
  const copy = contact && impact.data ? contactDeleteCopy(contact.name, impact.data) : null;

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={(next) => !next && onClose()}
      loading={impact.isPending}
      title={copy?.title ?? `Delete ${contact?.name ?? "this contact"}?`}
      description={copy?.description ?? failureMessage(impact.error, "check what deleting them would change")}
      confirmLabel={copy?.confirmLabel}
      onConfirm={async () => {
        try {
          await remove.mutateAsync(id);
        } catch (error) {
          toast.error(failureMessage(error, "delete the contact"));
          throw error;
        }
        toast.success("Contact deleted.");
        onDeleted?.();
      }}
    />
  );
}
