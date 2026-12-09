import { z } from "zod";
import { optionalText, requiredText } from "../fields";

/** Spec 1.1, Organization. Name uniqueness is checked by the form against the list, and by the API. */
export const organizationSchema = z.object({
  name: requiredText(200, "Enter the organization's name."),
  website: optionalText(300),
  industry: optionalText(100),
  notes: optionalText(5000),
});

export type OrganizationFormInput = z.input<typeof organizationSchema>;
export type OrganizationFormValues = z.output<typeof organizationSchema>;

/** Another organization with this name, ignoring capitals (spec 1.1). */
export function nameTaken(name: string, others: readonly { id: number; name: string }[], self?: number): string | null {
  const wanted = name.trim().toLocaleLowerCase("en-US");
  const match = others.find((other) => other.id !== self && other.name.toLocaleLowerCase("en-US") === wanted);
  return match ? `There's already an organization called ${match.name}.` : null;
}
