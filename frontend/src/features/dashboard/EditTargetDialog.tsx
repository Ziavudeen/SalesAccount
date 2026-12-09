import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { useUpdateTarget } from "@/api/settings";
import { controlProps, FormError, FormField } from "@/components/FormField";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { count, money } from "@/lib/format";
import { applyApiError } from "../formErrors";

/** Spec 1.1: one amount in whole US dollars, at least $1 (and at most the API's $1,000,000,000). */
export const targetSchema = z.object({
  monthly_target: z
    .string()
    .trim()
    .min(1, "Enter the monthly target in US dollars.")
    .transform((value) => value.replace(/[$,\s]/g, ""))
    .refine((value) => /^\d+$/.test(value), "Enter the target in whole dollars, such as 60000.")
    .transform((value) => Number(value))
    .refine((value) => value >= 1, "Enter a target of at least $1.")
    .refine((value) => value <= 1_000_000_000, "Enter a target up to $1,000,000,000."),
});

type TargetInput = z.input<typeof targetSchema>;
type TargetValues = z.output<typeof targetSchema>;

/** The small form behind "Edit target" (DSH-8). */
export function EditTargetDialog({ open, target, onClose }: { open: boolean; target: number; onClose: () => void }) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit target</DialogTitle>
          <DialogDescription className="text-[14px] text-ink-muted">The same target applies to every month.</DialogDescription>
        </DialogHeader>
        {open && <TargetFields target={target} onDone={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

function TargetFields({ target, onDone }: { target: number; onDone: () => void }) {
  const update = useUpdateTarget();
  const [failure, setFailure] = useState("");
  const form = useForm<TargetInput, unknown, TargetValues>({
    resolver: zodResolver(targetSchema),
    defaultValues: { monthly_target: count(target) },
  });
  const error = form.formState.errors.monthly_target?.message;

  async function submit(values: TargetValues) {
    setFailure("");
    try {
      if (values.monthly_target !== target) {
        await update.mutateAsync(values.monthly_target);
        toast.success(`Monthly target set to ${money(values.monthly_target)}.`);
      }
      onDone();
    } catch (failed) {
      setFailure(applyApiError(failed, form.setError, ["monthly_target"] as const, {}, "save the target"));
    }
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(submit)}>
      <FormField name="monthly-target" label="Monthly target (USD)" required error={error}>
        <Input inputMode="numeric" autoComplete="off" {...controlProps("monthly-target", error, true)} {...form.register("monthly_target")} />
      </FormField>
      <FormError message={failure} />
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="quiet">Cancel</Button>
        </DialogClose>
        <Button type="submit" disabled={form.formState.isSubmitting}>
          Save
        </Button>
      </DialogFooter>
    </form>
  );
}
