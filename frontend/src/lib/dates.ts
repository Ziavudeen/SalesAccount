// Days and times. A close date or follow-up date is a plain day ("2026-12-10"),
// always read with parseDay, never with new Date(string): new Date("2026-12-10")
// is midnight UTC, which is the day before in the Americas (Risk 6).

import { addDays, differenceInCalendarDays, endOfMonth, format, isSameYear, parseISO } from "date-fns";
import { isOpen, type Stage } from "./stages";

/** A day as "YYYY-MM-DD". */
export type Day = string;

/** A day as a local date at midnight. */
export function parseDay(day: Day): Date {
  return parseISO(day);
}

export function toDay(date: Date): Day {
  return format(date, "yyyy-MM-dd");
}

/** Today on this computer. */
export function todayDay(): Day {
  return toDay(new Date());
}

export function addDaysToDay(day: Day, days: number): Day {
  return toDay(addDays(parseDay(day), days));
}

/** The local day a time falls on. */
export function localDay(iso: string): Day {
  return toDay(new Date(iso));
}

/** A time as a "When" field shows it, in local time: "2026-12-09T14:30". */
export function toLocalInput(time: string | Date): string {
  return format(typeof time === "string" ? new Date(time) : time, "yyyy-MM-dd'T'HH:mm");
}

/** A "When" field's local time as an ISO time in UTC, as the API takes it. */
export function fromLocalInput(value: string): string {
  return parseISO(value).toISOString();
}

/** LATE-1: open, with a close date before today. Due today isn't late. */
export function isLate(stage: Stage, closeDate: Day, today: Day): boolean {
  return isOpen(stage) && closeDate < today;
}

export type FollowUpGroup = "overdue" | "today" | "upcoming";

/** ACT-3. */
export function followUpGroup(day: Day, today: Day): FollowUpGroup {
  if (day < today) return "overdue";
  if (day === today) return "today";
  return "upcoming";
}

/** "3 days overdue", "Due today" or "Thu, Dec 10". */
export function dueLabel(day: Day, today: Day): string {
  const late = differenceInCalendarDays(parseDay(today), parseDay(day));
  if (late > 0) return `${late} ${late === 1 ? "day" : "days"} overdue`;
  if (late === 0) return "Due today";
  const date = parseDay(day);
  return format(date, isSameYear(date, parseDay(today)) ? "EEE, MMM d" : "EEE, MMM d, yyyy");
}

/** A timeline's day heading: "Today", "Yesterday", "Thursday, December 3". */
export function dayHeading(day: Day, today: Day): string {
  const ago = differenceInCalendarDays(parseDay(today), parseDay(day));
  if (ago === 0) return "Today";
  if (ago === 1) return "Yesterday";
  const date = parseDay(day);
  return format(date, isSameYear(date, parseDay(today)) ? "EEEE, MMMM d" : "EEEE, MMMM d, yyyy");
}

/** The days left in the month, counting today (DSH-2). */
export function daysLeftInMonth(today: Day): number {
  const date = parseDay(today);
  return differenceInCalendarDays(endOfMonth(date), date) + 1;
}

/** The dashboard's accent line: "Wednesday, December 9". */
export function longDate(today: Day): string {
  return format(parseDay(today), "EEEE, MMMM d");
}

export function monthName(day: Day): string {
  return format(parseDay(day), "MMMM");
}
