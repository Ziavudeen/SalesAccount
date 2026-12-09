import { zodResolver } from "@hookform/resolvers/zod";
import { TriangleAlert } from "lucide-react";
import { useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { useContact, useCreateContact, useUpdateContact } from "@/api/contacts";
import { useOrganizations } from "@/api/organizations";
import type { Contact, ContactDetail, Ref } from "@/api/types";
import { controlProps, FormError, FormField } from "@/components/FormField";
import { RecordCombobox } from "@/components/RecordCombobox";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { changedFields, hasChanges } from "@/lib/diff";
import { plural } from "@/lib/format";
import { STATUSES, STATUS_NAMES, type Status } from "@/lib/stages";
import { applyApiError } from "../formErrors";
import { contactSchema, type ContactFormInput, type ContactFormValues } from "./schema";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The contact to edit; left out to add one. */
  contact?: Contact;
  /** When adding from an organization's page, that organization (TBL-7). */
  organization?: Ref;
  onAdded?: (contact: ContactDetail) => void;
};

/** Add or edit a contact, in a dialog. */
export function ContactForm({ open, onOpenChange, contact, organization, onAdded }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{contact ? "Edit contact" : "Add contact"}</DialogTitle>
        </DialogHeader>
        <ContactFields contact={contact} organization={organization} onAdded={onAdded} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

const FIELDS = ["name", "email", "phone", "job_title", "organization_id", "status"] as const;

/**
 * LNK-4: changing the organization of someone who is main contact on deals at
 * their old organization removes them from those deals. Says so before saving.
 */
export function mainContactWarning(contact: ContactDetail, chosenOrganization: number | null): string | null {
  const old = contact.organization;
  if (!old || chosenOrganization === old.id) return null;
  const deals = contact.deals.filter((deal) => deal.organization.id === old.id).length;
  if (deals === 0) return null;
  return `${contact.name} is the main contact on ${plural(deals, "deal")} at ${old.name}. Saving with a new organization removes them as main contact on ${deals === 1 ? "that deal" : "those deals"}.`;
}

function ContactFields({
  contact,
  organization,
  onAdded,
  onDone,
}: {
  contact?: Contact;
  organization?: Ref;
  onAdded?: (contact: ContactDetail) => void;
  onDone: () => void;
}) {
  const organizations = useOrganizations();
  const detail = useContact(contact?.id ?? 0, Boolean(contact));
  const create = useCreateContact();
  const update = useUpdateContact(contact?.id ?? 0);
  const [failure, setFailure] = useState("");

  const original: ContactFormInput = {
    name: contact?.name ?? "",
    email: contact?.email ?? "",
    phone: contact?.phone ?? "",
    job_title: contact?.job_title ?? "",
    organization_id: contact ? (contact.organization?.id ?? null) : (organization?.id ?? null),
    status: contact?.status ?? "lead",
  };
  const form = useForm<ContactFormInput, unknown, ContactFormValues>({ resolver: zodResolver(contactSchema), defaultValues: original });
  const { errors, isSubmitting } = form.formState;
  const chosenOrganization = useWatch({ control: form.control, name: "organization_id" });

  const options = useMemo(() => (organizations.data ?? []).map((o) => ({ id: o.id, name: o.name })), [organizations.data]);
  const warning = detail.data ? mainContactWarning(detail.data, chosenOrganization) : null;

  async function submit(values: ContactFormValues) {
    setFailure("");
    try {
      if (contact) {
        const changes = changedFields(
          { ...contact, organization_id: contact.organization?.id ?? null },
          values,
        );
        if (hasChanges(changes)) {
          await update.mutateAsync(changes);
          toast.success("Changes saved.");
        }
      } else {
        const added = await create.mutateAsync(values);
        toast.success("Contact added.");
        onAdded?.(added);
      }
      onDone();
    } catch (error) {
      setFailure(applyApiError(error, form.setError, FIELDS, {}, contact ? "save the contact" : "add the contact"));
    }
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(submit)}>
      <div className="grid grid-cols-2 gap-x-4 gap-y-4">
        <FormField name="name" label="Name" required error={errors.name?.message} className="col-span-2">
          <Input autoComplete="off" {...controlProps("name", errors.name?.message, true)} {...form.register("name")} />
        </FormField>
        <FormField name="email" label="Email" error={errors.email?.message}>
          <Input type="email" autoComplete="off" {...controlProps("email", errors.email?.message)} {...form.register("email")} />
        </FormField>
        <FormField name="phone" label="Phone" error={errors.phone?.message}>
          <Input type="tel" autoComplete="off" {...controlProps("phone", errors.phone?.message)} {...form.register("phone")} />
        </FormField>
        <FormField name="job_title" label="Job title" error={errors.job_title?.message} className="col-span-2">
          <Input autoComplete="off" {...controlProps("job_title", errors.job_title?.message)} {...form.register("job_title")} />
        </FormField>
        <FormField name="organization_id" label="Organization" error={errors.organization_id?.message}>
          <Controller
            control={form.control}
            name="organization_id"
            render={({ field }) => (
              <RecordCombobox
                id={controlProps("organization_id").id}
                value={field.value}
                onChange={field.onChange}
                options={options}
                placeholder="Choose an organization"
                searchPlaceholder="Search organizations"
                emptyText="No organizations match"
                noneLabel="No organization"
                invalid={Boolean(errors.organization_id)}
              />
            )}
          />
        </FormField>
        <FormField name="status" label="Status" required error={errors.status?.message}>
          <Controller
            control={form.control}
            name="status"
            render={({ field }) => (
              <Select value={field.value} onValueChange={(value) => field.onChange(value as Status)}>
                <SelectTrigger {...controlProps("status", errors.status?.message, true)}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUSES.map((status) => (
                    <SelectItem key={status} value={status}>
                      {STATUS_NAMES[status]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>
      </div>
      {warning && (
        <p aria-live="polite" className="mt-5 flex gap-2.5 rounded-control bg-marigold-tint px-3 py-2.5 text-[13px] leading-5 text-marigold-strong">
          <TriangleAlert size={16} aria-hidden="true" className="mt-0.5 flex-none" />
          <span>{warning}</span>
        </p>
      )}
      <FormError message={failure} />
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="quiet">Cancel</Button>
        </DialogClose>
        <Button type="submit" disabled={isSubmitting}>
          {contact ? "Save" : "Add contact"}
        </Button>
      </DialogFooter>
    </form>
  );
}
