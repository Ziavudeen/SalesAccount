import { api, expect, resetData, test } from "./fixtures";
import {
  chooseRecord,
  collator,
  column,
  dialog,
  getContacts,
  getOrganizations,
  heading,
  message,
  money,
  organizationNamed,
  resultCount,
  rows,
  searchBox,
  type Contact,
  type Deal,
  type Organization,
} from "./helpers";

const HARBOR = "Harbor & Pine Logistics";

test.beforeEach(async () => {
  await resetData("sample");
});

/** An organization with no deals but some contacts, which can be deleted (DEL-3). */
async function organizationWithoutDeals(): Promise<{ organization: Organization; contacts: number }> {
  for (const organization of await getOrganizations()) {
    const impact = await api<{ deal_count: number; contact_count: number }>(`/organizations/${organization.id}/delete-impact`);
    if (impact.deal_count === 0 && impact.contact_count > 0) return { organization, contacts: impact.contact_count };
  }
  throw new Error("The sample data has no organization without deals");
}

test("the table starts sorted by name, searches as you type and clears an empty search (TBL-1, TBL-2)", async ({ page }) => {
  const organizations = await getOrganizations();
  await page.goto("/organizations");
  await expect(resultCount(page)).toHaveText(`${organizations.length} organizations`);
  await expect(heading(page, "Name")).toHaveAttribute("aria-sort", "ascending");
  const names = await column(page, 0);
  expect(names).toEqual([...organizations.map((o) => o.name)].sort(collator.compare));

  await searchBox(page).pressSequentially("harb");
  await expect(resultCount(page)).toHaveText("1 organization");
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page).first()).toContainText(HARBOR);

  // The search covers industry and website too.
  await searchBox(page).fill("harborpine.example");
  await expect(rows(page)).toHaveCount(1);

  await searchBox(page).fill("zzzz");
  await expect(page.getByText("No organizations match 'zzzz'")).toBeVisible();
  await page.getByRole("button", { name: "Clear search" }).click();
  await expect(searchBox(page)).toHaveValue("");
  await expect(resultCount(page)).toHaveText(`${organizations.length} organizations`);
});

test("every heading sorts both ways, and the search and sort survive a reload (TBL-1, TBL-4)", async ({ page }) => {
  const organizations = await getOrganizations();
  await page.goto("/organizations");

  const columns: { name: string; index: number; value: (o: Organization) => string | number | null; shown: (v: string | number) => string }[] = [
    { name: "Industry", index: 1, value: (o) => o.industry, shown: String },
    { name: "Website", index: 2, value: (o) => o.website, shown: String },
    { name: "Contacts", index: 3, value: (o) => o.contact_count, shown: String },
    { name: "Open deals", index: 4, value: (o) => o.open_deal_count, shown: String },
    { name: "Open pipeline", index: 5, value: (o) => o.open_pipeline_value, shown: (v) => money(Number(v)) },
    // Name last: it starts sorted, so its first click would sort it descending.
    { name: "Name", index: 0, value: (o) => o.name, shown: String },
  ];
  for (const { name, index, value, shown } of columns) {
    const values = organizations.map(value).filter((v): v is string | number => v !== null && v !== "");
    const compare = (a: string | number, b: string | number) => (typeof a === "number" ? a - Number(b) : collator.compare(a, String(b)));
    const ascending = [...values].sort(compare);
    const button = heading(page, name).getByRole("button");

    await button.click();
    await expect(heading(page, name)).toHaveAttribute("aria-sort", "ascending");
    expect((await column(page, index))[0]).toBe(shown(ascending[0]));

    await button.click();
    await expect(heading(page, name)).toHaveAttribute("aria-sort", "descending");
    expect((await column(page, index))[0]).toBe(shown(ascending[ascending.length - 1]));
  }

  await searchBox(page).fill("s");
  await heading(page, "Open pipeline").getByRole("button").click();
  await expect(heading(page, "Open pipeline")).toHaveAttribute("aria-sort", "ascending");
  await page.reload();
  await expect(searchBox(page)).toHaveValue("s");
  await expect(heading(page, "Open pipeline")).toHaveAttribute("aria-sort", "ascending");
});

test("adding an organization saves it, and a name taken in other capitals is refused by the field", async ({ page }) => {
  await page.goto("/organizations");
  await page.getByRole("button", { name: "Add organization" }).click();
  const form = dialog(page);
  await expect(form.getByRole("heading", { name: "Add organization" })).toBeVisible();

  await form.getByLabel("Name").fill(HARBOR.toUpperCase());
  await form.getByRole("button", { name: "Add organization" }).click();
  await expect(form.getByText(`There's already an organization called ${HARBOR}.`)).toBeVisible();
  await expect(form.getByLabel("Name")).toHaveAttribute("aria-invalid", "true");

  await form.getByLabel("Name").fill("Bluefin Analytics");
  await form.getByLabel("Website").fill("bluefin.example");
  await form.getByLabel("Industry").fill("Software");
  await form.getByLabel("Notes").fill("Met at the logistics fair.");
  await form.getByRole("button", { name: "Add organization" }).click();
  await expect(message(page, "Organization added.")).toBeVisible();
  await expect(form).toBeHidden();

  await page.reload();
  await searchBox(page).fill("bluefin");
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page).first()).toContainText("Bluefin Analytics");
  await expect(rows(page).first()).toContainText("Software");
  await expect(rows(page).first().getByRole("link", { name: "bluefin.example" })).toHaveAttribute("href", "https://bluefin.example");
});

test("editing an organization saves the change", async ({ page }) => {
  await page.goto("/organizations");
  await page.getByRole("button", { name: `Edit ${HARBOR}` }).click();
  const form = dialog(page);
  await expect(form.getByLabel("Name")).toHaveValue(HARBOR);
  await form.getByLabel("Industry").fill("Freight and storage");
  await form.getByRole("button", { name: "Save" }).click();
  await expect(message(page, "Changes saved.")).toBeVisible();

  await page.reload();
  await searchBox(page).fill("harbor");
  await expect(rows(page).first()).toContainText("Freight and storage");
  expect((await organizationNamed(HARBOR)).industry).toBe("Freight and storage");
});

test("an organization's page shows its notes, website, contacts and deals (LNK-5)", async ({ page }) => {
  const harbor = await organizationNamed(HARBOR);
  const detail = await api<Organization & { contacts: Contact[]; deals: Deal[] }>(`/organizations/${harbor.id}`);
  await page.goto("/organizations");
  await page.getByRole("link", { name: HARBOR }).click();
  await expect(page).toHaveURL(`/organizations/${harbor.id}`);
  await expect(page.getByRole("heading", { level: 1, name: HARBOR })).toBeVisible();
  await expect(page).toHaveTitle(`${HARBOR} · Accountable`);

  await expect(page.getByText(detail.notes!)).toBeVisible();
  await expect(page.getByRole("link", { name: detail.website!, exact: true })).toHaveAttribute("href", `https://${detail.website}`);
  const contacts = page.getByRole("list", { name: "Contacts" });
  await expect(contacts.getByRole("listitem")).toHaveCount(detail.contacts.length);
  for (const contact of detail.contacts) await expect(contacts.getByRole("link", { name: contact.name })).toBeVisible();
  const deals = page.getByRole("list", { name: "Deals" });
  await expect(deals.getByRole("listitem")).toHaveCount(detail.deals.length);
  for (const deal of detail.deals) await expect(deals.getByRole("link", { name: deal.name })).toBeVisible();
});

test("adding a contact or deal on an organization's page fills in the organization (TBL-7)", async ({ page }) => {
  const harbor = await organizationNamed(HARBOR);
  await page.goto(`/organizations/${harbor.id}`);

  await page.getByRole("button", { name: "Add contact" }).click();
  await expect(dialog(page).getByRole("combobox", { name: "Organization" })).toHaveText(HARBOR);
  await dialog(page).getByLabel("Name").fill("Priya Nair");
  await dialog(page).getByRole("button", { name: "Add contact" }).click();
  await expect(message(page, "Contact added.")).toBeVisible();
  await expect(page.getByRole("list", { name: "Contacts" }).getByRole("link", { name: "Priya Nair" })).toBeVisible();

  await page.getByRole("button", { name: "Add deal" }).click();
  await expect(dialog(page).getByRole("combobox", { name: "Organization" })).toHaveText(HARBOR);
  await chooseRecord(page, "Main contact", "Priya Nair");
  await dialog(page).getByLabel("Name").fill("Depot scanners");
  await dialog(page).getByLabel("Value (USD)").fill("12000");
  await dialog(page).getByRole("button", { name: "Add deal" }).click();
  await expect(message(page, "Deal added.")).toBeVisible();
  await expect(page.getByRole("list", { name: "Deals" }).getByRole("link", { name: "Depot scanners" })).toBeVisible();

  const added = (await api<Deal[]>("/deals")).find((d) => d.name === "Depot scanners")!;
  expect(added.organization.id).toBe(harbor.id);
  expect(added.contact?.name).toBe("Priya Nair");
});

test("an organization with deals can't be deleted, and View its deals goes to its page (DEL-2)", async ({ page }) => {
  const harbor = await organizationNamed(HARBOR);
  const impact = await api<{ deal_count: number }>(`/organizations/${harbor.id}/delete-impact`);
  await page.goto("/organizations");
  await page.getByRole("button", { name: `Delete ${HARBOR}` }).click();
  const alert = page.getByRole("alertdialog");
  await expect(alert.getByRole("heading", { name: `${HARBOR} can't be deleted yet` })).toBeVisible();
  await expect(alert).toContainText(`It has ${impact.deal_count} deals. Move them to another organization or delete them first.`);
  await expect(alert.getByRole("button", { name: /^Delete/ })).toHaveCount(0);

  await alert.getByRole("button", { name: "View its deals" }).click();
  await expect(page).toHaveURL(`/organizations/${harbor.id}#deals`);
  await expect(page.getByRole("heading", { name: "Deals", exact: true })).toBeInViewport();
  expect((await getOrganizations()).some((o) => o.id === harbor.id)).toBe(true);
});

test("deleting an organization without deals keeps its contacts, with no organization (DEL-3)", async ({ page }) => {
  const { organization, contacts } = await organizationWithoutDeals();
  const theirs = (await getContacts()).filter((c) => c.organization?.id === organization.id).map((c) => c.id);
  await page.goto("/organizations");
  await page.getByRole("button", { name: `Delete ${organization.name}` }).click();
  const alert = page.getByRole("alertdialog");
  await expect(alert.getByRole("heading", { name: `Delete ${organization.name}?` })).toBeVisible();
  const kept = contacts === 1 ? "Its 1 contact will be kept" : `Its ${contacts} contacts will be kept`;
  await expect(alert).toContainText(`${kept}, with no organization. This can't be undone.`);
  await alert.getByRole("button", { name: "Delete organization" }).click();
  await expect(message(page, "Organization deleted.")).toBeVisible();
  await expect(page.getByRole("link", { name: organization.name })).toHaveCount(0);

  const after = await getContacts();
  for (const id of theirs) expect(after.find((c) => c.id === id)?.organization).toBeNull();
});

test("cancelling a delete changes nothing (DEL-1)", async ({ page }) => {
  const { organization } = await organizationWithoutDeals();
  await page.goto("/organizations");
  await page.getByRole("button", { name: `Delete ${organization.name}` }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("alertdialog")).toBeHidden();
  await expect(page.getByRole("link", { name: organization.name })).toBeVisible();
  expect((await getOrganizations()).some((o) => o.id === organization.id)).toBe(true);
});

test("deleting an organization from its page goes back to the table (DEL-7)", async ({ page }) => {
  const added = await api<Organization>("/organizations", { method: "POST", body: JSON.stringify({ name: "Short-lived Ltd" }) });
  await page.goto(`/organizations/${added.id}`);
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete organization" }).click();
  await expect(page).toHaveURL("/organizations");
  await expect(message(page, "Organization deleted.")).toBeVisible();
  expect((await getOrganizations()).some((o) => o.id === added.id)).toBe(false);
});
