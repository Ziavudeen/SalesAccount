import { useState, type ReactNode } from "react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from "./ui/alert-dialog";
import { Button } from "./ui/button";
import { Skeleton } from "./ui/skeleton";

export type ConfirmDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description: ReactNode;
  /** The confirm button, such as "Delete deal". Leave out when there's nothing to confirm. */
  confirmLabel?: string;
  /** Runs on confirm. The dialog closes once it succeeds and stays open if it throws. */
  onConfirm?: () => Promise<unknown> | void;
  /** A button in place of the confirm button, such as "View its deals". */
  alternative?: { label: string; onSelect: () => void };
  /** Defaults to "Cancel", or "Close" when there's nothing to confirm. */
  cancelLabel?: string;
  /** While the counts behind the wording are loading. */
  loading?: boolean;
};

/** Asks before something that can't be undone (DEL-1). */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  onConfirm,
  alternative,
  cancelLabel,
  loading = false,
}: ConfirmDialogProps) {
  const [pending, setPending] = useState(false);

  async function confirm() {
    if (!onConfirm) return;
    setPending(true);
    try {
      await onConfirm();
      onOpenChange(false);
    } catch {
      // The caller says what went wrong; the dialog stays open to try again.
    } finally {
      setPending(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
      <AlertDialogContent>
        {loading ? (
          <div role="status" aria-label="Loading" className="flex flex-col gap-3">
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        ) : (
          <>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription>{description}</AlertDialogDescription>
          </>
        )}
        <AlertDialogFooter>
          {alternative && (
            <Button variant="quiet" onClick={alternative.onSelect}>
              {alternative.label}
            </Button>
          )}
          <AlertDialogCancel asChild>
            <Button variant="quiet" disabled={pending}>
              {cancelLabel ?? (confirmLabel ? "Cancel" : "Close")}
            </Button>
          </AlertDialogCancel>
          {confirmLabel && !loading && (
            <Button variant="danger" onClick={confirm} disabled={pending}>
              {confirmLabel}
            </Button>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
