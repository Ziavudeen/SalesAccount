// Words and formats (spec 2.10).

import { differenceInCalendarDays, format, isSameYear } from "date-fns";
import { localDay, parseDay, type Day } from "./dates";

const whole = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

/** "$48,000": always with its $ sign, in whole dollars. */
export function money(amount: number): string {
  const rounded = Math.round(amount);
  return `${rounded < 0 ? "-" : ""}$${whole.format(Math.abs(rounded))}`;
}

/** Short money for chart axes: "$50k", "$1.2M". */
export function moneyShort(amount: number): string {
  if (amount === 0) return "$0";
  if (Math.abs(amount) >= 1_000_000) {
    const millions = amount / 1_000_000;
    return `$${Number.isInteger(millions) ? millions : millions.toFixed(1)}M`;
  }
  if (Math.abs(amount) >= 1_000) return `$${Math.round(amount / 1_000)}k`;
  return `$${Math.round(amount)}`;
}

/** "75%". */
export function percent(value: number): string {
  return `${Math.round(value)}%`;
}

/** "1,500". */
export function count(value: number): string {
  return whole.format(value);
}

/** "1 deal", "3 deals". */
export function plural(value: number, one: string, many = `${one}s`): string {
  return `${count(value)} ${value === 1 ? one : many}`;
}

/** "Dec 8" in the current year, "Jan 15, 2027" otherwise. */
export function shortDate(day: Day, today: Day): string {
  const date = parseDay(day);
  return format(date, isSameYear(date, parseDay(today)) ? "MMM d" : "MMM d, yyyy");
}

/** "2:30 PM", in this computer's time zone. */
export function clockTime(iso: string): string {
  return format(new Date(iso), "h:mm a");
}

/** "Just now", "5 min ago", "2 hours ago", "Yesterday", then the date. */
export function relativeTime(iso: string, now: Date): string {
  const then = new Date(iso);
  const minutes = Math.floor((now.getTime() - then.getTime()) / 60_000);
  const today = format(now, "yyyy-MM-dd");
  if (minutes < 0) return shortDate(localDay(iso), today);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const days = differenceInCalendarDays(now, then);
  if (days === 0) {
    const hours = Math.floor(minutes / 60);
    return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
  }
  if (days === 1) return "Yesterday";
  return shortDate(localDay(iso), today);
}

/** A website as a link: `https://` is added when it was typed without a scheme (spec 1.1). */
export function websiteHref(website: string): string {
  return /^https?:\/\//i.test(website) ? website : `https://${website}`;
}

/** A website as shown: without its scheme or a trailing slash. */
export function websiteLabel(website: string): string {
  return website.replace(/^https?:\/\//i, "").replace(/\/$/, "");
}

/** A deal's expected revenue: its value times its probability (STG-10), in whole dollars for display. */
export function expectedRevenue(value: number, probability: number): number {
  return (value * probability) / 100;
}

/** A person's initials for a card: "Ana Silva" is "AS", "Cher" is "C". */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "";
  const first = words[0][0];
  const last = words.length > 1 ? words[words.length - 1][0] : "";
  return (first + last).toUpperCase();
}
