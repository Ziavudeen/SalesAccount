import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { useUpdateActivity } from "@/api/activities";
import type { ActivityEntry, ActivityPatch } from "@/api/types";
import { ActivityIcon } from "@/components/ActivityChip";
import { controlProps, FormError, FormField } from "@/components/FormField";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { fromLocalInput, toLocalInput } from "@/lib/dates";
import { changedFields, hasChanges } from "@/lib/diff";
import { ACTIVITY_NAMES, ACTIVITY_TYPES } from "@/lib/stages";
import { applyApiError } from "../formErrors";
import { activitySchema, type ActivityFormInput, type ActivityFormValues } from "./schema";

const FIELDS = ["type", "description", "occurred_at", "follow_up_date", "follow_up_done"] as const;

/** Edit an activity, in a dialog (ACT-2). Open while `activity` is set. */
export function ActivityForm({ activity, onClose }: { activity: ActivityEntry | null; onClose: () => void }) {
  // Keep showing the activity while the dialog closes.
  const shown = useRef(activity);
  if (activity) shown.current = activity;
  return (
    <Dialog open={activity !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>Edit activity</DialogTitle>
        </DialogHeader>
        {shown.current && <ActivityFields key={shown.current.id} activity={shown.current} onDone={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

/** The activity as the form shows it: "When" in local time, blanks as "". */
function formValues(activity: ActivityEntry): ActivityFormInput {
  return {
    type: activity.type,
    description: activity.description,
    occurred_at: toLocalInput(activity.occurred_at),
    follow_up_date: activity.follow_up_date ?? "",
    follow_up_done: activity.follow_up_done,
  };
}

function ActivityFields({ activity, onDone }: { activity: ActivityEntry; onDone: () => void }) {
  const update = useUpdateActivity();
  const [failure, setFailure] = useState("");
  const form = useForm<ActivityFormInput, unknown, ActivityFormValues>({
    resolver: zodResolver(activitySchema),
    defaultValues: formValues(activity),
  });
  const { errors, isSubmitting } = form.formState;
  const followUpDate = form.watch("follow_up_date");

  // Done belongs to a follow-up: with no date it's cleared, as the API does.
  useEffect(() => {
    if (!followUpDate && form.getValues("follow_up_done")) form.setValue("follow_up_done", false, { shouldDirty: true });
  }, [followUpDate, form]);

  async function submit(values: ActivityFormValues) {
    setFailure("");
    const original = { ...formValues(activity), follow_up_date: activity.follow_up_date };
    const { occurred_at, ...rest } = changedFields(original, values);
    const changes: ActivityPatch = { ...rest, ...(occurred_at ? { occurred_at: fromLocalInput(occurred_at) } : {}) };
    try {
      if (hasChanges(changes)) {
        await update.mutateAsync({ id: activity.id, changes });
        toast.success("Changes saved.");
      }
      onDone();
    } catch (error) {
      setFailure(applyApiError(error, form.setError, FIELDS, {}, `save the ${activity.type}`));
    }
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(submit)}>
      <div className="grid grid-cols-2 gap-x-4 gap-y-4">
        <div className="col-span-2 flex flex-col gap-1.5">
          <Label id="activity-type-label">Type</Label>
          <Controller
            control={form.control}
            name="type"
            render={({ field }) => (
              <ToggleGroup
                type="single"
                aria-labelledby="activity-type-label"
                value={field.value}
                onValueChange={(value) => value && field.onChange(value)}
                className="self-start"
              >
                {ACTIVITY_TYPES.map((option) => (
                  <ToggleGroupItem key={option} value={option}>
                    <ActivityIcon type={option} size={14} />
                    {ACTIVITY_NAMES[option]}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            )}
          />
        </div>
        <FormField name="activity-description" label="Description" required error={errors.description?.message} className="col-span-2">
          <Textarea rows={4} {...controlProps("activity-description", errors.description?.message, true)} {...form.register("description")} />
        </FormField>
        <FormField name="activity-when" label="When" required error={errors.occurred_at?.message}>
          <Input
            type="datetime-local"
            {...controlProps("activity-when", errors.occurred_at?.message, true)}
            {...form.register("occurred_at")}
          />
        </FormField>
        <FormField name="activity-follow-up" label="Follow-up date" error={errors.follow_up_date?.message}>
          <Input type="date" {...controlProps("activity-follow-up", errors.follow_up_date?.message)} {...form.register("follow_up_date")} />
        </FormField>
        <div className="col-span-2 flex items-center gap-2">
          <Controller
            control={form.control}
            name="follow_up_done"
            render={({ field }) => (
              <Checkbox
                id="activity-done"
                checked={field.value}
                disabled={!followUpDate}
                aria-describedby="activity-done-hint"
                onCheckedChange={(checked) => field.onChange(checked === true)}
              />
            )}
          />
          <label htmlFor="activity-done" className="text-[14px] leading-5">
            Done
          </label>
          {!followUpDate && (
            <span id="activity-done-hint" className="text-[12px] leading-4 text-ink-muted">
              Only a follow-up can be marked done.
            </span>
          )}
        </div>
      </div>
      <FormError message={failure} />
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="quiet">Cancel</Button>
        </DialogClose>
        <Button type="submit" disabled={isSubmitting}>
          Save
        </Button>
      </DialogFooter>
    </form>
  );
}
