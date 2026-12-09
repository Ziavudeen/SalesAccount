import { api, expect, resetData, test } from "./fixtures";
import {
  chooseOption,
  chooseRecord,
  column,
  dialog,
  getContacts,
  getDeals,
  heading,
  message,
  rows,
  searchBox,
  shortDate,
  today,
  type Deal,
} from "./helpers";

test.beforeEach(async () => {
  await resetData("sample");
});

const STAGES = ["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"];
const OPEN = new Set(["new", "qualified", "proposal", "negotiation"]);

async function lateDeal(): Promise<Deal> {
  const now = today();
  const late = (await getDeals()).find((d) => OPEN.has(d.stage) && d.close_date < now);
  if (!late) throw new Error("The sample data has no late deal");
  return late;
}

async function dealIn(stage: Deal["stage"]): Promise<Deal> {
  const deal = (await getDeals()).find((d) => d.stage === stage);
  if (!deal) throw new Error(`No ${stage} deal in the sample data`);
  return deal;
}

test("the table starts with the soonest close date, and stage sorts in pipeline order (TBL-3, TBL-4)", async ({ page }) => {
  const deals = await getDeals();
  const soonest = deals.map((d) => d.close_date).sort()[0];
  await page.goto("/deals");
  await expect(heading(page, "Close date")).toHaveAttribute("aria-sort", "ascending");
  expect((await column(page, 7))[0]).toContain(shortDate(soonest));

  await heading(page, "Stage").getByRole("button").click();
  const ascending = (await column(page, 3)).map((s) => STAGES.indexOf(s));
  expect(ascending).toEqual([...ascending].sort((a, b) => a - b));
  expect(ascending[0]).toBe(0);

  await heading(page, "Stage").getByRole("button").click();
  const descending = (await column(page, 3)).map((s) => STAGES.indexOf(s));
  expect(descending).toEqual([...descending].sort((a, b) => b - a));
  expect(descending[0]).toBe(5);
});

test("a late deal is labelled in the table, on its page and on its organization's page (LATE-2)", async ({ page }) => {
  const late = await lateDeal();
  await page.goto("/deals");
  await searchBox(page).fill(late.name);
  const row = rows(page).filter({ has: page.getByRole("link", { name: late.name, exact: true }) }).filter({ hasText: late.organization.name });
  await expect(row).toContainText("Late");
  await expect(row).toContainText(shortDate(late.close_date));

  await page.goto(`/deals/${late.id}`);
  await expect(page.getByRole("heading", { level: 1, name: late.name })).toBeVisible();
  await expect(page.locator("header").getByText("Late", { exact: true })).toBeVisible();

  await page.goto(`/organizations/${late.organization.id}`);
  const item = page.getByRole("list", { name: "Deals" }).getByRole("listitem").filter({ has: page.getByRole("link", { name: late.name, exact: true }) });
  await expect(item).toContainText("Late");
});

test("a deal needs an organization, and its main contact comes from that organization (LNK-2, LNK-3)", async ({ page }) => {
  const contacts = await getContacts();
  const [first, second] = [...new Map(contacts.filter((c) => c.organization).map((c) => [c.organization!.id, c.organization!])).values()];
  await page.goto("/deals");
  await page.getByRole("button", { name: "Add deal" }).click();
  const form = dialog(page);
  await form.getByLabel("Name").fill("Fleet tracking");
  await form.getByLabel("Value (USD)").fill("20000");
  await form.getByRole("button", { name: "Add deal" }).click();
  await expect(form.getByText("Choose an organization.")).toBeVisible();

  const mainContact = form.getByRole("combobox", { name: "Main contact" });
  await expect(mainContact).toBeDisabled();
  await chooseRecord(page, "Organization", first.name);
  await expect(mainContact).toBeEnabled();
  await mainContact.click();
  const theirs = contacts.filter((c) => c.organization?.id === first.id).map((c) => c.name);
  // Each option shows the name, then the job title.
  const options = page.getByRole("listbox").getByRole("option");
  await expect(options).toHaveCount(theirs.length + 1);
  await expect(options.first()).toHaveText("No main contact");
  for (const name of theirs) await expect(options.filter({ hasText: name })).toHaveCount(1);
  await options.filter({ hasText: theirs[0] }).click();
  await expect(mainContact).toHaveText(theirs[0]);

  await chooseRecord(page, "Organization", second.name);
  await expect(mainContact).toHaveText("No main contact");

  await form.getByRole("button", { name: "Add deal" }).click();
  await expect(message(page, "Deal added.")).toBeVisible();
  const added = (await getDeals()).find((d) => d.name === "Fleet tracking")!;
  expect(added.organization.id).toBe(second.id);
  expect(added.contact).toBeNull();
});

test("choosing a stage fills its probability, and Won fixes 100% and today's close date (STG-4, STG-6, STG-7)", async ({ page }) => {
  const open = await dealIn("qualified");
  await page.goto(`/deals/${open.id}`);
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  const form = dialog(page);

  await chooseOption(page, "Stage", "Proposal");
  await expect(form.getByLabel("Probability (%)")).toHaveValue("50");
  await chooseOption(page, "Stage", "Won");
  await expect(form.getByLabel("Probability (%)")).toHaveValue("100");
  await expect(form.getByLabel("Probability (%)")).toHaveAttribute("readonly", "");
  await expect(form.getByLabel("Close date", { exact: true })).toHaveValue(today());
  await expect(form.getByLabel("Expected close date")).toHaveCount(0);

  await form.getByRole("button", { name: "Save" }).click();
  await expect(message(page, "Changes saved.")).toBeVisible();
  await page.reload();
  await expect(page.locator("header").getByText("Won", { exact: true })).toBeVisible();
  const saved = await api<Deal>(`/deals/${open.id}`);
  expect(saved).toMatchObject({ stage: "won", probability: 100, close_date: today() });
});

test("a probability set by hand survives an edit of another field (STG-5)", async ({ page }) => {
  const deal = await dealIn("proposal");
  await page.goto(`/deals/${deal.id}`);
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await dialog(page).getByLabel("Probability (%)").fill("33");
  await dialog(page).getByRole("button", { name: "Save" }).click();
  await expect(message(page, "Changes saved.")).toBeVisible();

  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await dialog(page).getByLabel("Value (USD)").fill("61000");
  await dialog(page).getByRole("button", { name: "Save" }).click();
  await expect(dialog(page)).toBeHidden();

  await page.reload();
  await expect(page.getByText("33%")).toBeVisible();
  await expect(page.getByText("$61,000")).toBeVisible();
  expect(await api<Deal>(`/deals/${deal.id}`)).toMatchObject({ probability: 33, value: 61_000 });
});

test("changing the stage in the form shows the move in the timeline (STG-9)", async ({ page }) => {
  const deal = await dealIn("proposal");
  await page.goto(`/deals/${deal.id}`);
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await chooseOption(page, "Stage", "Negotiation");
  await expect(dialog(page).getByLabel("Probability (%)")).toHaveValue("75");
  await dialog(page).getByRole("button", { name: "Save" }).click();
  await expect(message(page, "Changes saved.")).toBeVisible();
  await page.reload();
  await expect(page.locator("header").getByText("Negotiation", { exact: true })).toBeVisible();

  const today = page.getByRole("region", { name: "Timeline" }).getByRole("region", { name: "Today" });
  await expect(today.getByRole("listitem").first()).toContainText("Moved from Proposal to Negotiation");
});

test("deleting a deal gives its activity count, and it's gone from the table and the board (DEL-5, DEL-7)", async ({ page }) => {
  let target: { deal: Deal; activities: number } | null = null;
  for (const deal of (await getDeals()).filter((d) => OPEN.has(d.stage))) {
    const impact = await api<{ activity_count: number }>(`/deals/${deal.id}/delete-impact`);
    if (impact.activity_count > 1) {
      target = { deal, activities: impact.activity_count };
      break;
    }
  }
  expect(target, "an open deal with activities").not.toBeNull();
  const { deal, activities } = target!;

  await page.goto(`/deals/${deal.id}`);
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  const alert = page.getByRole("alertdialog");
  await expect(alert.getByRole("heading", { name: `Delete ${deal.name}?` })).toBeVisible();
  await expect(alert).toContainText(`This also deletes its ${activities} activities and its stage history. This can't be undone.`);
  await alert.getByRole("button", { name: "Delete deal" }).click();
  await expect(page).toHaveURL("/deals");
  await expect(message(page, "Deal deleted.")).toBeVisible();

  expect((await getDeals()).some((d) => d.id === deal.id)).toBe(false);
  const board = await api<{ columns: { deals: Deal[] }[] }>("/pipeline");
  expect(board.columns.flatMap((c) => c.deals).some((d) => d.id === deal.id)).toBe(false);
});

test("a deal that doesn't exist says so, with a link back to the table", async ({ page, allowConsoleError }) => {
  allowConsoleError(/404/);
  await page.goto("/deals/999999");
  await expect(page.getByText("This deal doesn't exist. It may have been deleted.")).toBeVisible();
  await page.getByRole("link", { name: "Back to deals" }).click();
  await expect(page).toHaveURL("/deals");
});
