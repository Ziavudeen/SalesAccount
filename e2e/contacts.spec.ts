import { api, expect, resetData, test } from "./fixtures";
import {
  chooseRecord,
  column,
  dialog,
  getContacts,
  getDeals,
  getOrganizations,
  heading,
  message,
  resultCount,
  rows,
  searchBox,
  today,
  type Contact,
  type Deal,
} from "./helpers";

test.beforeEach(async () => {
  await resetData("sample");
});

const OPEN = new Set(["new", "qualified", "proposal", "negotiation"]);

/** A contact who is main contact on at least one deal, and those deals. */
async function mainContact(where: (deals: Deal[]) => boolean = () => true): Promise<{ contact: Contact; deals: Deal[] }> {
  const deals = await getDeals();
  for (const contact of await getContacts()) {
    const theirs = deals.filter((d) => d.contact?.id === contact.id);
    if (theirs.length > 0 && contact.organization && where(theirs)) return { contact, deals: theirs };
  }
  throw new Error("No such main contact in the sample data");
}

test("the status chips show counts and filter, together with the search, and survive a reload (TBL-6)", async ({ page }) => {
  const contacts = await getContacts();
  const customers = contacts.filter((c) => c.status === "customer");
  await page.goto("/contacts");
  const chips = page.getByRole("radiogroup", { name: "Status" });
  await expect(chips.getByRole("radio")).toHaveText([
    `All ${contacts.length}`,
    `Leads ${contacts.filter((c) => c.status === "lead").length}`,
    `Qualified ${contacts.filter((c) => c.status === "qualified").length}`,
    `Customers ${customers.length}`,
  ]);

  await chips.getByRole("radio", { name: /^Customers/ }).click();
  await expect(page).toHaveURL(/status=customer/);
  await expect(resultCount(page)).toHaveText(`${customers.length} contacts`);
  for (const status of await column(page, 1)) expect(status).toBe("Customer");

  const organization = customers[0].organization!.name;
  const expected = customers.filter((c) => c.organization?.name === organization).length;
  await searchBox(page).fill(organization);
  await expect(resultCount(page)).toHaveText(`${expected} ${expected === 1 ? "contact" : "contacts"}`);

  await page.reload();
  await expect(chips.getByRole("radio", { name: /^Customers/ })).toHaveAttribute("aria-checked", "true");
  await expect(searchBox(page)).toHaveValue(organization);
  await expect(resultCount(page)).toHaveText(`${expected} ${expected === 1 ? "contact" : "contacts"}`);
});

test("60 contacts make two pages, and a new search goes back to page 1 (TBL-5)", async ({ page }) => {
  await page.goto("/contacts");
  await expect(resultCount(page)).toHaveText("60 contacts");
  await expect(rows(page)).toHaveCount(50);
  await expect(page.getByText("1–50 of 60")).toBeVisible();

  await page.getByRole("button", { name: "Next" }).click();
  await expect(rows(page)).toHaveCount(10);
  await expect(page.getByText("51–60 of 60")).toBeVisible();
  await expect(page).toHaveURL(/page=2/);

  await searchBox(page).fill("e");
  await expect(page).not.toHaveURL(/page=/);
  await expect(page.getByText(/^1–/)).toBeVisible();
});

test("status sorts Lead, Qualified, Customer (TBL-4)", async ({ page }) => {
  await page.goto("/contacts");
  await heading(page, "Status").getByRole("button").click();
  const order = ["Lead", "Qualified", "Customer"];
  const statuses = (await column(page, 1)).map((s) => order.indexOf(s));
  expect(statuses).toEqual([...statuses].sort((a, b) => a - b));
  expect(statuses[0]).toBe(0);

  await heading(page, "Status").getByRole("button").click();
  expect((await column(page, 1))[0]).toBe("Customer");
});

test("a contact can be added with no organization, starting as a Lead, and a bad email is refused (LNK-1)", async ({ page }) => {
  await page.goto("/contacts");
  await page.getByRole("button", { name: "Add contact" }).click();
  const form = dialog(page);
  await expect(form.getByRole("combobox", { name: "Status" })).toHaveText("Lead");
  await expect(form.getByRole("combobox", { name: "Organization" })).toHaveText("No organization");

  await form.getByLabel("Name").fill("Sam Rivers");
  await form.getByLabel("Email").fill("sam@rivers");
  await form.getByRole("button", { name: "Add contact" }).click();
  await expect(form.getByText("Enter an email address, such as ana@example.com.")).toBeVisible();

  await form.getByLabel("Email").fill("sam@rivers.example");
  await form.getByRole("button", { name: "Add contact" }).click();
  await expect(message(page, "Contact added.")).toBeVisible();

  await page.reload();
  await searchBox(page).fill("Sam Rivers");
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page).first()).toContainText("Lead");
  const sam = (await getContacts()).find((c) => c.name === "Sam Rivers")!;
  expect(sam.organization).toBeNull();
  expect(sam.status).toBe("lead");
});

test("moving a main contact to another organization warns first, then clears them from those deals (LNK-4)", async ({ page }) => {
  const { contact, deals } = await mainContact();
  const other = (await getOrganizations()).find((o) => o.id !== contact.organization!.id)!;
  await page.goto(`/contacts/${contact.id}`);
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await chooseRecord(page, "Organization", other.name);
  const count = deals.length === 1 ? "1 deal" : `${deals.length} deals`;
  await expect(dialog(page)).toContainText(
    `${contact.name} is the main contact on ${count} at ${contact.organization!.name}. Saving with a new organization removes them as main contact`,
  );
  await dialog(page).getByRole("button", { name: "Save" }).click();
  await expect(message(page, "Changes saved.")).toBeVisible();
  await expect(page.getByRole("link", { name: other.name }).first()).toBeVisible();

  const after = await getDeals();
  for (const deal of deals) expect(after.find((d) => d.id === deal.id)!.contact).toBeNull();
});

test("a contact's page shows their organization, an email link and their deals, late ones labelled (LNK-5, LATE-2)", async ({ page }) => {
  const now = today();
  const { contact, deals } = await mainContact((theirs) => theirs.some((d) => OPEN.has(d.stage) && d.close_date < now));
  await page.goto("/contacts");
  await searchBox(page).fill(contact.name);
  await page.getByRole("link", { name: contact.name, exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: contact.name })).toBeVisible();
  await expect(page).toHaveTitle(`${contact.name} · Accountable`);

  await expect(page.getByRole("link", { name: contact.organization!.name }).first()).toHaveAttribute(
    "href",
    `/organizations/${contact.organization!.id}`,
  );
  if (contact.email) await expect(page.getByRole("link", { name: contact.email })).toHaveAttribute("href", `mailto:${contact.email}`);

  const list = page.getByRole("list", { name: "Deals" });
  await expect(list.getByRole("listitem")).toHaveCount(deals.length);
  for (const deal of deals) {
    const item = list.getByRole("listitem").filter({ has: page.getByRole("link", { name: deal.name, exact: true }) });
    const late = OPEN.has(deal.stage) && deal.close_date < now;
    if (late) await expect(item).toContainText("Late");
    else await expect(item).not.toContainText("Late");
  }
});

test("adding a deal on a contact's page fills in the contact and their organization (TBL-7)", async ({ page }) => {
  const { contact } = await mainContact();
  await page.goto(`/contacts/${contact.id}`);
  await page.getByRole("button", { name: "Add deal" }).click();
  const form = dialog(page);
  await expect(form.getByRole("combobox", { name: "Organization" })).toHaveText(contact.organization!.name);
  await expect(form.getByRole("combobox", { name: "Main contact" })).toHaveText(contact.name);
  await form.getByLabel("Name").fill("Extra seats");
  await form.getByLabel("Value (USD)").fill("9500");
  await form.getByRole("button", { name: "Add deal" }).click();
  await expect(message(page, "Deal added.")).toBeVisible();
  await expect(page.getByRole("list", { name: "Deals" }).getByRole("link", { name: "Extra seats" })).toBeVisible();

  const added = (await getDeals()).find((d) => d.name === "Extra seats")!;
  expect(added.contact?.id).toBe(contact.id);
  expect(added.organization.id).toBe(contact.organization!.id);
});

test("deleting a contact gives both counts, and keeps their deals with no main contact (DEL-4)", async ({ page }) => {
  let found: { contact: Contact; deals: Deal[]; activities: number } | null = null;
  const deals = await getDeals();
  for (const contact of await getContacts()) {
    const theirs = deals.filter((d) => d.contact?.id === contact.id);
    if (theirs.length === 0) continue;
    const impact = await api<{ activity_count: number; deal_count: number }>(`/contacts/${contact.id}/delete-impact`);
    if (impact.activity_count > 0) {
      found = { contact, deals: theirs, activities: impact.activity_count };
      break;
    }
  }
  expect(found, "a contact with activities and deals").not.toBeNull();
  const { contact, deals: theirs, activities } = found!;

  await page.goto("/contacts");
  await searchBox(page).fill(contact.name);
  await page.getByRole("button", { name: `Delete ${contact.name}` }).click();
  const alert = page.getByRole("alertdialog");
  await expect(alert.getByRole("heading", { name: `Delete ${contact.name}?` })).toBeVisible();
  const activityText = activities === 1 ? "the 1 activity logged" : `the ${activities} activities logged`;
  const dealText = theirs.length === 1 ? "The 1 deal where they're the main contact is kept" : `The ${theirs.length} deals where they're the main contact are kept`;
  await expect(alert).toContainText(`This also deletes ${activityText} on this contact.`);
  await expect(alert).toContainText(`${dealText}, with no main contact. This can't be undone.`);
  await alert.getByRole("button", { name: "Delete contact" }).click();
  await expect(message(page, "Contact deleted.")).toBeVisible();
  await expect(page.getByText(`No contacts match '${contact.name}'`)).toBeVisible();

  const after = await getDeals();
  for (const deal of theirs) expect(after.find((d) => d.id === deal.id)?.contact).toBeNull();
});
