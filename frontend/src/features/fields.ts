// Field rules shared by the forms. They repeat the backend's (backend/schemas.py),
// with messages written for the person filling in the form.

import { z } from "zod";
import { count } from "@/lib/format";

function tooLong(max: number): string {
  return `Use ${count(max)} characters or fewer.`;
}

/** Required text, trimmed. */
export function requiredText(max: number, missing: string) {
  return z.string().trim().min(1, missing).max(max, tooLong(max));
}

/** Optional text, trimmed; blank becomes null. */
export function optionalText(max: number) {
  return z
    .string()
    .trim()
    .max(max, tooLong(max))
    .transform((value) => (value === "" ? null : value));
}

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** Optional; must look like an email address. */
export function optionalEmail() {
  return z
    .string()
    .trim()
    .refine((value) => value === "" || (value.length <= 320 && EMAIL.test(value)), "Enter an email address, such as ana@example.com.")
    .transform((value) => (value === "" ? null : value));
}

/** Whole US dollars from $0 to $100,000,000, typed with or without "$" and commas. */
export function wholeDollars() {
  return z
    .string()
    .trim()
    .min(1, "Enter the value in US dollars.")
    .transform((value) => value.replace(/[$,\s]/g, ""))
    .refine((value) => /^\d+$/.test(value), "Enter the value in whole dollars, such as 48000.")
    .transform((value) => Number(value))
    .refine((value) => value <= 100_000_000, "Enter a value up to $100,000,000.");
}

/** A whole percent from 0 to 100. */
export function wholePercent() {
  return z
    .string()
    .trim()
    .refine((value) => /^\d{1,3}$/.test(value) && Number(value) <= 100, "Enter a whole percent from 0 to 100.")
    .transform((value) => Number(value));
}

/** A required day, as the date input gives it: "2026-12-10". */
export function requiredDay(missing: string) {
  return z
    .string()
    .min(1, missing)
    .regex(/^\d{4}-\d{2}-\d{2}$/, missing);
}

/** A record chosen from a list; null until one is. */
export function requiredRecord(missing: string) {
  return z
    .number()
    .int()
    .positive()
    .nullable()
    .refine((value) => value !== null, missing)
    .transform((value) => value as number);
}

export function optionalRecord() {
  return z.number().int().positive().nullable();
}
