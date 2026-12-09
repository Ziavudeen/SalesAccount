import { z } from "zod";
import { STATUSES } from "@/lib/stages";
import { optionalEmail, optionalRecord, optionalText, requiredText } from "../fields";

/** Spec 1.1, Contact. */
export const contactSchema = z.object({
  name: requiredText(200, "Enter the contact's name."),
  email: optionalEmail(),
  phone: optionalText(50),
  job_title: optionalText(200),
  organization_id: optionalRecord(),
  status: z.enum(STATUSES),
});

export type ContactFormInput = z.input<typeof contactSchema>;
export type ContactFormValues = z.output<typeof contactSchema>;
