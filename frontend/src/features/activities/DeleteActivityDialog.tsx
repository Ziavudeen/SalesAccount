import { useRef } from "react";
import { toast } from "sonner";
import { useDeleteActivity } from "@/api/activities";
import { failureMessage } from "@/api/client";
import type { ActivityEntry } from "@/api/types";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { activityDeleteCopy } from "@/lib/deleteCopy";
import { ACTIVITY_NAMES } from "@/lib/stages";

/** "Delete this call?" (DEL-6). Open while `activity` is set. */
export function DeleteActivityDialog({ activity, onClose }: { activity: ActivityEntry | null; onClose: () => void }) {
  const remove = useDeleteActivity();
  // Keep the wording while the dialog closes.
  const shown = useRef(activity);
  if (activity) shown.current = activity;
  const type = shown.current?.type ?? "note";
  const copy = activityDeleteCopy(type);

  return (
    <ConfirmDialog
      open={activity !== null}
      onOpenChange={(open) => !open && onClose()}
      title={copy.title}
      description={copy.description}
      confirmLabel={copy.confirmLabel}
      onConfirm={async () => {
        if (!activity) return;
        try {
          await remove.mutateAsync(activity.id);
        } catch (error) {
          toast.error(failureMessage(error, `delete the ${type}`));
          throw error;
        }
        toast.success(`${ACTIVITY_NAMES[type]} deleted.`);
      }}
    />
  );
}
