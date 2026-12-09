import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { useCreateOrganization, useOrganizations, useUpdateOrganization } from "@/api/organizations";
import type { Organization, OrganizationDetail } from "@/api/types";
import { controlProps, FormError, FormField } from "@/components/FormField";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { changedFields, hasChanges } from "@/lib/diff";
import { applyApiError } from "../formErrors";
import { nameTaken, organizationSchema, type OrganizationFormInput, type OrganizationFormValues } from "./schema";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The organization to edit; left out to add one. */
  organization?: Organization;
  onAdded?: (organization: OrganizationDetail) => void;
};

/** Add or edit an organization, in a dialog (TBL-7). */
export function OrganizationForm({ open, onOpenChange, organization, onAdded }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{organization ? "Edit organization" : "Add organization"}</DialogTitle>
        </DialogHeader>
        <OrganizationFields organization={organization} onAdded={onAdded} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

const FIELDS = ["name", "website", "industry", "notes"] as const;

function OrganizationFields({
  organization,
  onAdded,
  onDone,
}: {
  organization?: Organization;
  onAdded?: (organization: OrganizationDetail) => void;
  onDone: () => void;
}) {
  const organizations = useOrganizations();
  const create = useCreateOrganization();
  const update = useUpdateOrganization(organization?.id ?? 0);
  const [failure, setFailure] = useState("");

  const form = useForm<OrganizationFormInput, unknown, OrganizationFormValues>({
    resolver: zodResolver(organizationSchema),
    defaultValues: {
      name: organization?.name ?? "",
      website: organization?.website ?? "",
      industry: organization?.industry ?? "",
      notes: organization?.notes ?? "",
    },
  });
  const { errors, isSubmitting } = form.formState;

  // Industry suggestions: the industries already in use.
  const industries = useMemo(() => {
    const names = new Set((organizations.data ?? []).map((o) => o.industry).filter((i): i is string => Boolean(i)));
    return [...names].sort((a, b) => a.localeCompare(b));
  }, [organizations.data]);

  async function submit(values: OrganizationFormValues) {
    setFailure("");
    const taken = nameTaken(values.name, organizations.data ?? [], organization?.id);
    if (taken) {
      form.setError("name", { message: taken }, { shouldFocus: true });
      return;
    }
    try {
      if (organization) {
        const changes = changedFields(organization, values);
        if (hasChanges(changes)) {
          await update.mutateAsync(changes);
          toast.success("Changes saved.");
        }
      } else {
        const added = await create.mutateAsync(values);
        toast.success("Organization added.");
        onAdded?.(added);
      }
      onDone();
    } catch (error) {
      setFailure(
        applyApiError(error, form.setError, FIELDS, { organization_name_taken: "name" }, organization ? "save the organization" : "add the organization"),
      );
    }
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(submit)}>
      <div className="grid grid-cols-2 gap-x-4 gap-y-4">
        <FormField name="name" label="Name" required error={errors.name?.message} className="col-span-2">
          <Input autoComplete="off" {...controlProps("name", errors.name?.message, true)} {...form.register("name")} />
        </FormField>
        <FormField name="website" label="Website" error={errors.website?.message}>
          <Input placeholder="harborpine.example" autoComplete="off" {...controlProps("website", errors.website?.message)} {...form.register("website")} />
        </FormField>
        <FormField name="industry" label="Industry" error={errors.industry?.message}>
          <Input list="industry-suggestions" autoComplete="off" {...controlProps("industry", errors.industry?.message)} {...form.register("industry")} />
          <datalist id="industry-suggestions">
            {industries.map((industry) => (
              <option key={industry} value={industry} />
            ))}
          </datalist>
        </FormField>
        <FormField name="notes" label="Notes" error={errors.notes?.message} className="col-span-2">
          <Textarea rows={4} {...controlProps("notes", errors.notes?.message)} {...form.register("notes")} />
        </FormField>
      </div>
      <FormError message={failure} />
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="quiet">Cancel</Button>
        </DialogClose>
        <Button type="submit" disabled={isSubmitting}>
          {organization ? "Save" : "Add organization"}
        </Button>
      </DialogFooter>
    </form>
  );
}
