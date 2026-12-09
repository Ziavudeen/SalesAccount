import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { useContacts } from "@/api/contacts";
import { useCreateDeal, useUpdateDeal } from "@/api/deals";
import { useOrganizations } from "@/api/organizations";
import type { Deal, DealInput, Ref } from "@/api/types";
import { controlProps, fieldIds, FormError, FormField } from "@/components/FormField";
import { RecordCombobox } from "@/components/RecordCombobox";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { addDaysToDay, todayDay } from "@/lib/dates";
import { changedFields, hasChanges } from "@/lib/diff";
import { isOpen, NEW_DEAL_CLOSE_DAYS, STAGES, STAGE_NAMES, USUAL_PROBABILITY, type Stage } from "@/lib/stages";
import { cn } from "@/lib/utils";
import { applyApiError } from "../formErrors";
import { dealSchema, type DealFormInput, type DealFormValues } from "./schema";

/** What an added deal starts with: from an organization's or contact's page, or a board column (TBL-7, BRD-8). */
export type DealPreset = { organization?: Ref | null; contact?: Ref | null; stage?: Stage };

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The deal to edit; left out to add one. */
  deal?: Deal;
  preset?: DealPreset;
  onAdded?: (deal: Deal) => void;
};

/** Add or edit a deal, in a dialog. */
export function DealForm({ open, onOpenChange, deal, preset, onAdded }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined} wide>
        <DialogHeader>
          <DialogTitle>{deal ? "Edit deal" : "Add deal"}</DialogTitle>
        </DialogHeader>
        <DealFields deal={deal} preset={preset} onAdded={onAdded} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

const FIELDS = ["name", "organization_id", "contact_id", "stage", "value", "probability", "close_date"] as const;

function startingValues(deal: Deal | undefined, preset: DealPreset | undefined, today: string): DealFormInput {
  if (deal) {
    return {
      name: deal.name,
      organization_id: deal.organization.id,
      contact_id: deal.contact?.id ?? null,
      stage: deal.stage,
      value: String(deal.value),
      probability: String(deal.probability),
      close_date: deal.close_date,
    };
  }
  const stage = preset?.stage ?? "new";
  return {
    name: "",
    organization_id: preset?.organization?.id ?? null,
    contact_id: preset?.contact?.id ?? null,
    stage,
    value: "",
    probability: String(USUAL_PROBABILITY[stage]),
    close_date: isOpen(stage) ? addDaysToDay(today, NEW_DEAL_CLOSE_DAYS) : today,
  };
}

function DealFields({
  deal,
  preset,
  onAdded,
  onDone,
}: {
  deal?: Deal;
  preset?: DealPreset;
  onAdded?: (deal: Deal) => void;
  onDone: () => void;
}) {
  const organizations = useOrganizations();
  const contacts = useContacts();
  const create = useCreateDeal();
  const update = useUpdateDeal(deal?.id ?? 0);
  const [failure, setFailure] = useState("");

  const form = useForm<DealFormInput, unknown, DealFormValues>({
    resolver: zodResolver(dealSchema),
    defaultValues: startingValues(deal, preset, todayDay()),
  });
  const { errors, isSubmitting } = form.formState;
  const stage = useWatch({ control: form.control, name: "stage" }) as Stage;
  const organizationId = useWatch({ control: form.control, name: "organization_id" });
  const closed = !isOpen(stage);

  const organizationOptions = useMemo(() => {
    const options = (organizations.data ?? []).map((o) => ({ id: o.id, name: o.name }));
    // Until the list loads, the preset or the deal's own organization can still be shown.
    const own = deal?.organization ?? preset?.organization;
    if (own && !options.some((o) => o.id === own.id)) options.push({ id: own.id, name: own.name });
    return options;
  }, [organizations.data, deal, preset]);

  // LNK-3: only the chosen organization's contacts.
  const contactOptions = useMemo(() => {
    if (organizationId === null) return [];
    const options = (contacts.data ?? [])
      .filter((c) => c.organization?.id === organizationId)
      .map((c) => ({ id: c.id, name: c.name, detail: c.job_title }));
    const own = deal?.contact ?? preset?.contact;
    const ownAtOrganization = deal ? deal.organization.id === organizationId : preset?.organization?.id === organizationId;
    if (own && ownAtOrganization && !options.some((c) => c.id === own.id)) options.push({ id: own.id, name: own.name, detail: null });
    return options;
  }, [contacts.data, organizationId, deal, preset]);

  function changeStage(next: Stage) {
    const previous = form.getValues("stage");
    form.setValue("stage", next, { shouldDirty: true });
    if (next === previous) return;
    // STG-4, STG-6: the new stage's usual probability, fixed for Won and Lost.
    form.setValue("probability", String(USUAL_PROBABILITY[next]), { shouldDirty: true, shouldValidate: true });
    // STG-7: Won or Lost fills in today, which can be changed before saving.
    if (!isOpen(next)) form.setValue("close_date", todayDay(), { shouldDirty: true, shouldValidate: true });
  }

  function changeOrganization(next: number | null) {
    const previous = form.getValues("organization_id");
    form.setValue("organization_id", next, { shouldDirty: true, shouldValidate: form.formState.isSubmitted });
    if (next === previous) return;
    // LNK-3: a main contact who isn't at the new organization is cleared.
    const contactId = form.getValues("contact_id");
    const contact = (contacts.data ?? []).find((c) => c.id === contactId);
    if (contactId !== null && contact?.organization?.id !== next) form.setValue("contact_id", null, { shouldDirty: true });
  }

  async function submit(values: DealFormValues) {
    setFailure("");
    try {
      if (deal) {
        const original = {
          name: deal.name,
          organization_id: deal.organization.id,
          contact_id: deal.contact?.id ?? null,
          stage: deal.stage,
          value: deal.value,
          probability: deal.probability,
          close_date: deal.close_date,
        };
        const changes: Partial<DealInput> = changedFields(original, values);
        // A change of stage sends the probability and date the form shows, so
        // what was seen is what's saved (STG-4, STG-7).
        if (changes.stage !== undefined) {
          changes.probability = values.probability;
          changes.close_date = values.close_date;
        }
        if (hasChanges(changes)) {
          await update.mutateAsync(changes);
          toast.success("Changes saved.");
        }
      } else {
        const added = await create.mutateAsync(values);
        toast.success("Deal added.");
        onAdded?.(added);
      }
      onDone();
    } catch (error) {
      setFailure(
        applyApiError(error, form.setError, FIELDS, { contact_not_at_organization: "contact_id" }, deal ? "save the deal" : "add the deal"),
      );
    }
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(submit)}>
      <div className="grid grid-cols-2 gap-x-4 gap-y-4">
        <FormField name="name" label="Name" required error={errors.name?.message} className="col-span-2">
          <Input autoComplete="off" placeholder="Growth plan, 40 seats" {...controlProps("name", errors.name?.message, true)} {...form.register("name")} />
        </FormField>

        <FormField name="organization_id" label="Organization" required error={errors.organization_id?.message}>
          <Controller
            control={form.control}
            name="organization_id"
            render={({ field }) => (
              <RecordCombobox
                id={controlProps("organization_id").id}
                value={field.value}
                onChange={changeOrganization}
                options={organizationOptions}
                placeholder="Choose an organization"
                searchPlaceholder="Search organizations"
                emptyText="No organizations match"
                invalid={Boolean(errors.organization_id)}
                describedBy={errors.organization_id ? fieldIds("organization_id").error : undefined}
              />
            )}
          />
        </FormField>

        <FormField
          name="contact_id"
          label="Main contact"
          error={errors.contact_id?.message}
          hint={organizationId === null ? "Choose an organization first." : undefined}
        >
          <Controller
            control={form.control}
            name="contact_id"
            render={({ field }) => (
              <RecordCombobox
                id={controlProps("contact_id").id}
                value={field.value}
                onChange={field.onChange}
                options={contactOptions}
                placeholder="No main contact"
                searchPlaceholder="Search contacts"
                emptyText="No contacts match"
                noneLabel="No main contact"
                disabled={organizationId === null}
                invalid={Boolean(errors.contact_id)}
                describedBy={errors.contact_id ? fieldIds("contact_id").error : fieldIds("contact_id").hint}
              />
            )}
          />
        </FormField>

        <FormField name="stage" label="Stage" required error={errors.stage?.message}>
          <Select value={stage} onValueChange={(value) => changeStage(value as Stage)}>
            <SelectTrigger {...controlProps("stage", errors.stage?.message, true)}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STAGES.map((option) => (
                <SelectItem key={option} value={option}>
                  {STAGE_NAMES[option]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>

        <FormField name="value" label="Value (USD)" required error={errors.value?.message}>
          <Input
            inputMode="numeric"
            autoComplete="off"
            placeholder="48000"
            className="num"
            {...controlProps("value", errors.value?.message, true)}
            {...form.register("value")}
          />
        </FormField>

        <FormField
          name="probability"
          label="Probability (%)"
          error={errors.probability?.message}
          hint={closed ? `Always ${USUAL_PROBABILITY[stage]}% for ${STAGE_NAMES[stage]}.` : undefined}
        >
          <Input
            inputMode="numeric"
            autoComplete="off"
            readOnly={closed}
            aria-readonly={closed || undefined}
            className={cn("num", closed && "cursor-default text-ink-muted")}
            {...controlProps("probability", errors.probability?.message)}
            {...form.register("probability")}
          />
        </FormField>

        <FormField name="close_date" label={closed ? "Close date" : "Expected close date"} required error={errors.close_date?.message}>
          <Input type="date" className="num" {...controlProps("close_date", errors.close_date?.message, true)} {...form.register("close_date")} />
        </FormField>
      </div>
      <FormError message={failure} />
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="quiet">Cancel</Button>
        </DialogClose>
        <Button type="submit" disabled={isSubmitting}>
          {deal ? "Save" : "Add deal"}
        </Button>
      </DialogFooter>
    </form>
  );
}
