import { z } from "zod";
import { STAGES } from "@/lib/stages";
import { optionalRecord, requiredDay, requiredRecord, requiredText, wholeDollars, wholePercent } from "../fields";

/** Spec 1.1, Deal. The stage rules (spec 1.2) are applied by the form as the stage changes. */
export const dealSchema = z.object({
  name: requiredText(200, "Enter the deal's name."),
  organization_id: requiredRecord("Choose an organization."),
  contact_id: optionalRecord(),
  stage: z.enum(STAGES),
  value: wholeDollars(),
  probability: wholePercent(),
  close_date: requiredDay("Choose a close date."),
});

export type DealFormInput = z.input<typeof dealSchema>;
export type DealFormValues = z.output<typeof dealSchema>;
