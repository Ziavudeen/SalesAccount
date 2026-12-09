import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { useLogActivity, type TimelineOf } from "@/api/activities";
import type { ActivityInput } from "@/api/types";
import { logActivitySchema, type LogActivityInput, type LogActivityValues } from "@/features/activities/schema";
import { applyApiError } from "@/features/formErrors";
import { fromLocalInput, toLocalInput } from "@/lib/dates";
import { ACTIVITY_NAMES, ACTIVITY_TYPES, type ActivityType } from "@/lib/stages";
import { ActivityIcon } from "./ActivityChip";
import { controlProps, fieldIds, FormError, FormField } from "./FormField";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "./ui/toggle-group";

const FIELDS = ["type", "description", "occurred_at", "follow_up_date"] as const;

const PLACEHOLDERS: Record<ActivityType, string> = {
  note: "Write a note",
  call: "What was said on the call?",
  email: "What was the email about?",
};

function startingValues(type: ActivityType): LogActivityInput {
  return { type, description: "", occurred_at: toLocalInput(new Date()), follow_up_date: "" };
}

/**
 * The form at the top of a timeline (spec 2.8): Note, Call or Email, the
 * description, "When" (now unless changed) and an optional follow-up date.
 */
export function ActivityComposer({ on }: { on: TimelineOf }) {
  const log = useLogActivity();
  const [failure, setFailure] = useState("");
  const form = useForm<LogActivityInput, unknown, LogActivityValues>({
    resolver: zodResolver(logActivitySchema),
    defaultValues: startingValues("note"),
  });
  // Reading dirtyFields subscribes to it, which getFieldState needs.
  const { errors, isSubmitting, dirtyFields } = form.formState;
  const whenChanged = Boolean(dirtyFields.occurred_at);
  const type = form.watch("type");

  // "When" keeps showing now until it's changed.
  useEffect(() => {
    if (whenChanged) return;
    const timer = window.setInterval(() => form.resetField("occurred_at", { defaultValue: toLocalInput(new Date()) }), 30_000);
    return () => window.clearInterval(timer);
  }, [form, whenChanged]);

  async function submit(values: LogActivityValues) {
    setFailure("");
    const input: ActivityInput = {
      type: values.type,
      description: values.description,
      follow_up_date: values.follow_up_date,
      ...(on.kind === "contact" ? { contact_id: on.id } : { deal_id: on.id }),
      // Left out, the API records the moment it's saved.
      ...(whenChanged && values.occurred_at ? { occurred_at: fromLocalInput(values.occurred_at) } : {}),
    };
    try {
      await log.mutateAsync(input);
      toast.success(`${ACTIVITY_NAMES[values.type]} logged.`);
      form.reset(startingValues(values.type));
    } catch (error) {
      setFailure(applyApiError(error, form.setError, FIELDS, {}, `log the ${values.type}`));
    }
  }

  const descriptionError = errors.description?.message;
  return (
    <form noValidate aria-label="Log activity" onSubmit={form.handleSubmit(submit)} className="flex flex-col gap-3">
      <Controller
        control={form.control}
        name="type"
        render={({ field }) => (
          <ToggleGroup
            type="single"
            aria-label="Type"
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
      <div className="flex flex-col gap-1.5">
        <label htmlFor={fieldIds("log-description").id} className="sr-only">
          Description
        </label>
        <Textarea
          rows={2}
          placeholder={PLACEHOLDERS[type]}
          {...controlProps("log-description", descriptionError, true)}
          {...form.register("description")}
        />
        {descriptionError && (
          <p id={fieldIds("log-description").error} className="text-[12px] leading-4 font-medium text-raspberry-strong">
            {descriptionError}
          </p>
        )}
      </div>
      <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
        <FormField name="log-when" label="When" error={errors.occurred_at?.message}>
          <Input type="datetime-local" {...controlProps("log-when", errors.occurred_at?.message)} {...form.register("occurred_at")} />
        </FormField>
        <FormField name="log-follow-up" label="Follow-up date" error={errors.follow_up_date?.message}>
          <Input type="date" {...controlProps("log-follow-up", errors.follow_up_date?.message)} {...form.register("follow_up_date")} />
        </FormField>
        <Button type="submit" disabled={isSubmitting} className="sm:mt-[22px]">
          Log activity
        </Button>
      </div>
      <FormError message={failure} />
    </form>
  );
}
