import type { Locator, Page } from "@playwright/test";
import { api } from "./fixtures";

// Shapes of the API's replies that the specs read.
export type Ref = { id: number; name: string };
export type Organization = {
  id: number;
  name: string;
  website: string | null;
  industry: string | null;
  notes: string | null;
  contact_count: number;
  open_deal_count: number;
  open_pipeline_value: number;
};
export type Contact = {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  job_title: string | null;
  organization: Ref | null;
  status: "lead" | "qualified" | "customer";
};
export type Deal = {
  id: number;
  name: string;
  organization: Ref;
  contact: Ref | null;
  stage: "new" | "qualified" | "proposal" | "negotiation" | "won" | "lost";
  value: number;
  probability: number;
  close_date: string;
};

/** Today on this computer, as the browser sees it. */
export function today(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

/** A day as the app writes it: "Dec 8", or "Jan 15, 2027" in another year. */
export function shortDate(day: string): string {
  const [year, month, date] = day.split("-").map(Number);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const label = `${months[month - 1]} ${date}`;
  return year === new Date().getFullYear() ? label : `${label}, ${year}`;
}

export function money(amount: number): string {
  return `$${Math.round(amount).toLocaleString("en-US")}`;
}

export const collator = new Intl.Collator("en-US", { sensitivity: "base", numeric: true });

export function table(page: Page): Locator {
  return page.getByRole("table");
}

/** The body rows of the screen's table. */
export function rows(page: Page): Locator {
  return page.locator("table tbody tr");
}

/** The text of one column, by its 0-based index, in the rows shown. */
export async function column(page: Page, index: number): Promise<string[]> {
  return rows(page).locator(`td:nth-child(${index + 1})`).allInnerTexts();
}

export function searchBox(page: Page): Locator {
  return page.getByRole("searchbox");
}

export function resultCount(page: Page): Locator {
  return page.getByTestId("result-count");
}

export function heading(page: Page, name: string): Locator {
  return page.getByRole("columnheader", { name, exact: true });
}

export function dialog(page: Page): Locator {
  return page.getByRole("dialog");
}

/** Picks a record in a searchable field, such as the organization in a form. */
export async function chooseRecord(page: Page, field: string, name: string): Promise<void> {
  await dialog(page).getByRole("combobox", { name: field, exact: true }).click();
  const list = page.getByRole("listbox");
  await page.getByRole("combobox", { name: /^Search / }).fill(name);
  await list.getByRole("option", { name, exact: true }).click();
}

/** Picks one of a fixed list, such as the stage in a form. */
export async function chooseOption(page: Page, field: string, name: string): Promise<void> {
  await dialog(page).getByRole("combobox", { name: field, exact: true }).click();
  await page.getByRole("option", { name, exact: true }).click();
}

/** A toast message after a change. */
export function message(page: Page, text: string | RegExp): Locator {
  return page.locator("[data-sonner-toast]").filter({ hasText: text });
}

export const getOrganizations = () => api<Organization[]>("/organizations");
export const getContacts = () => api<Contact[]>("/contacts");
export const getDeals = () => api<Deal[]>("/deals");

export async function organizationNamed(name: string): Promise<Organization> {
  const match = (await getOrganizations()).find((o) => o.name === name);
  if (!match) throw new Error(`No organization called ${name}`);
  return match;
}
