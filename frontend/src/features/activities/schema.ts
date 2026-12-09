import { z } from "zod";
import { ACTIVITY_TYPES } from "@/lib/stages";
import { requiredText } from "../fields";

const description = requiredText(5000, "Describe the activity.");

/** An optional day from a date field; blank becomes null. */
const followUpDate = z
  .string()
  .regex(/^(\d{4}-\d{2}-\d{2})?$/, "Enter a date, such as Dec 10.")
  .transform((value) => (value === "" ? null : value));

/** The form at the top of a timeline. "When" left blank means now. */
export const logActivitySchema = z.object({
  type: z.enum(ACTIVITY_TYPES),
  description,
  occurred_at: z.string(),
  follow_up_date: followUpDate,
});

/** The edit dialog (spec 2.8): every field, and "When" can't be blank. */
export const activitySchema = z.object({
  type: z.enum(ACTIVITY_TYPES),
  description,
  occurred_at: z.string().min(1, "Enter when it happened."),
  follow_up_date: followUpDate,
  follow_up_done: z.boolean(),
});

export type LogActivityInput = z.input<typeof logActivitySchema>;
export type LogActivityValues = z.output<typeof logActivitySchema>;
export type ActivityFormInput = z.input<typeof activitySchema>;
export type ActivityFormValues = z.output<typeof activitySchema>;
