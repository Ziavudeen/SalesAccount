import type { Locator, Page } from "@playwright/test";
import { api, expect, resetData, test } from "./fixtures";
import { chooseRecord, dialog, getDeals, getOrganizations, message, money, shortDate, today, type Deal } from "./helpers";

test.beforeEach(async () => {
  await resetData("sample");
});

type Stage = Deal["stage"];
const NAMES: Record<Stage, string> = { new: "New", qualified: "Qualified", proposal: "Proposal", negotiation: "Negotiation", won: "Won", lost: "Lost" };
const OPEN: Stage[] = ["new", "qualified", "proposal", "negotiation"];
type Board = { columns: { stage: Stage; deals: Deal[] }[] };

const getBoard = () => api<Board>("/pipeline");

function list(page: Page, stage: Stage): Locator {
  return page.getByRole("list", { name: `${NAMES[stage]} deals` });
}

function card(page: Page, id: number): Locator {
  return page.locator(`[data-deal-id="${id}"]`);
}

/** The ids of a column's cards, top to bottom. */
async function order(page: Page, stage: Stage): Promise<number[]> {
  return list(page, stage)
    .locator("[data-deal-id]")
    .evaluateAll((cards) => cards.map((c) => Number((c as HTMLElement).dataset.dealId)));
}

async function columnOrder(stage: Stage): Promise<number[]> {
  return (await getBoard()).columns.find((c) => c.stage === stage)!.deals.map((d) => d.id);
}

/** Drags a card with the mouse onto the top or bottom half of another card, or into a column. */
async function drag(page: Page, from: Locator, to: Locator, half: "top" | "bottom" = "top") {
  const a = (await from.boundingBox())!;
  const b = (await to.boundingBox())!;
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(a.x + a.width / 2 + 8, a.y + a.height / 2 + 8, { steps: 3 });
  const y = half === "top" ? b.y + 12 : b.y + b.height - 12;
  await page.mouse.move(b.x + b.width / 2, y, { steps: 15 });
  await page.mouse.move(b.x + b.width / 2, y + (half === "top" ? -2 : 2), { steps: 2 });
  await page.mouse.up();
}

function figure(page: Page, label: string): Locator {
  return page.locator("dl[aria-label='Open deals'] div").filter({ hasText: label }).locator("dd");
}

function header(page: Page, stage: Stage): Locator {
  return page.getByRole("region", { name: NAMES[stage], exact: true }).locator("header");
}

function daysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

test("six columns in stage order; Won and Lost hold the deals closed in the last 30 days (BRD-1)", async ({ page }) => {
  const deals = await getDeals();
  await page.goto("/pipeline");
  await expect(page).toHaveTitle("Pipeline · Accountable");
  await expect(page.locator("section header h2")).toHaveText(Object.values(NAMES));

  const since = daysAgo(30);
  for (const stage of ["won", "lost"] as const) {
    await expect(header(page, stage)).toContainText("Closed in the last 30 days");
    const expected = deals.filter((d) => d.stage === stage && d.close_date >= since).map((d) => d.id);
    expect((await order(page, stage)).sort()).toEqual(expected.sort());
  }
  for (const stage of OPEN) {
    const expected = deals.filter((d) => d.stage === stage).map((d) => d.id);
    expect((await order(page, stage)).sort(), stage).toEqual(expected.sort());
  }
});

test("cards show their fields, and late ones are labelled (BRD-2, LATE-2)", async ({ page }) => {
  const deals = (await getBoard()).columns.flatMap((c) => c.deals);
  await page.goto("/pipeline");
  const withContact = deals.find((d) => d.contact)!;
  const shown = card(page, withContact.id);
  await expect(shown).toContainText(withContact.organization.name);
  await expect(shown).toContainText(withContact.name);
  await expect(shown).toContainText(money(withContact.value));
  await expect(shown).toContainText(`${withContact.probability}%`);
  await expect(shown).toContainText(shortDate(withContact.close_date));
  await expect(shown.getByText(`Main contact ${withContact.contact!.name}`)).toBeAttached();

  const now = today();
  for (const deal of deals) {
    const late = OPEN.includes(deal.stage) && deal.close_date < now;
    if (late) await expect(card(page, deal.id), deal.name).toContainText("Late");
    else await expect(card(page, deal.id), deal.name).not.toContainText("Late");
  }
});

test("a card dragged from Qualified to Proposal changes at once, then stays where it was dropped (BRD-3, BRD-6, BRD-7, STG-4)", async ({ page }) => {
  const board = await getBoard();
  const qualified = board.columns.find((c) => c.stage === "qualified")!.deals;
  const proposal = board.columns.find((c) => c.stage === "proposal")!.deals;
  const moving = qualified[0];
  const open = board.columns.filter((c) => OPEN.includes(c.stage)).flatMap((c) => c.deals);
  const expected = open.reduce((sum, d) => sum + (d.value * d.probability) / 100, 0) + (moving.value * 25) / 100;

  // Hold the server's reply back until the screen has been checked.
  let release!: () => void;
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/api/deals/*/move", async (route) => {
    await held;
    await route.continue();
  });

  await page.goto("/pipeline");
  await drag(page, card(page, moving.id), card(page, proposal[1].id), "top");

  await expect(list(page, "proposal").locator(`[data-deal-id="${moving.id}"]`)).toBeVisible();
  expect(await order(page, "proposal")).toEqual([proposal[0].id, moving.id, ...proposal.slice(1).map((d) => d.id)]);
  await expect(card(page, moving.id)).toContainText("50%");
  await expect(header(page, "proposal")).toContainText(money(proposal.reduce((s, d) => s + d.value, 0) + moving.value));
  await expect(header(page, "qualified")).toContainText(money(qualified.slice(1).reduce((s, d) => s + d.value, 0)));
  await expect(figure(page, "Expected revenue")).toHaveText(money(expected));

  const saved = page.waitForResponse("**/api/deals/*/move");
  release();
  await saved;
  await page.reload();
  expect(await columnOrder("proposal")).toEqual([proposal[0].id, moving.id, ...proposal.slice(1).map((d) => d.id)]);
  expect(await order(page, "proposal")).toEqual(await columnOrder("proposal"));

  await page.goto(`/deals?q=${encodeURIComponent(moving.name)}`);
  const row = page.locator("table tbody tr").filter({ hasText: moving.organization.name }).filter({ hasText: moving.name });
  await expect(row).toContainText("Proposal");
  await expect(row).toContainText("50%");
});

test("a card dragged lower and higher in its own column keeps its place after a reload (BRD-4, BRD-5)", async ({ page }) => {
  const before = await columnOrder("qualified");
  const stageChanges = async (id: number) =>
    (await api<{ kind: string }[]>(`/deals/${id}/timeline`)).filter((e) => e.kind === "stage_change").length;
  const changes = [await stageChanges(before[0]), await stageChanges(before[3])];
  await page.goto("/pipeline");

  await drag(page, card(page, before[0]), card(page, before[2]), "bottom");
  const lower = [before[1], before[2], before[0], ...before.slice(3)];
  await expect.poll(() => columnOrder("qualified")).toEqual(lower);

  await drag(page, card(page, before[3]), card(page, lower[0]), "top");
  const higher = [before[3], ...lower.filter((id) => id !== before[3])];
  await expect.poll(() => columnOrder("qualified")).toEqual(higher);

  await page.reload();
  expect(await order(page, "qualified")).toEqual(higher);
  // A move within a column records no stage change (STG-9).
  expect([await stageChanges(before[0]), await stageChanges(before[3])]).toEqual(changes);
});

test("a card dragged to Won closes today, and dragged back keeps that date and shows late (STG-7, STG-8)", async ({ page }) => {
  const board = await getBoard();
  const negotiation = board.columns.find((c) => c.stage === "negotiation")!.deals[0];
  const won = board.columns.find((c) => c.stage === "won")!.deals.find((d) => d.close_date < today())!;
  await page.goto("/pipeline");

  await drag(page, card(page, negotiation.id), list(page, "won").locator("[data-deal-id]").first(), "top");
  await expect(message(page, `Moved to Won. Close date set to today, ${shortDate(today())}.`)).toBeVisible();
  await expect.poll(async () => (await api<Deal>(`/deals/${negotiation.id}`)).stage).toBe("won");
  expect(await api<Deal>(`/deals/${negotiation.id}`)).toMatchObject({ probability: 100, close_date: today() });

  await drag(page, card(page, won.id), list(page, "proposal").locator("[data-deal-id]").first(), "top");
  await expect(message(page, `Reopened at Proposal. It keeps its close date, ${shortDate(won.close_date)}, so it shows as late.`)).toBeVisible();
  await expect(list(page, "proposal").locator(`[data-deal-id="${won.id}"]`)).toContainText("Late");
  await expect.poll(async () => (await api<Deal>(`/deals/${won.id}`)).stage).toBe("proposal");
  expect(await api<Deal>(`/deals/${won.id}`)).toMatchObject({ probability: 50, close_date: won.close_date });
});

test("a move that fails goes back, with a message (BRD-7)", async ({ page, allowConsoleError }) => {
  allowConsoleError(/500/);
  const board = await getBoard();
  const moving = board.columns.find((c) => c.stage === "new")!.deals[0];
  const before = await columnOrder("new");
  await page.route("**/api/deals/*/move", (route) => route.fulfill({ status: 500, contentType: "application/json", body: "{}" }));
  await page.goto("/pipeline");

  await drag(page, card(page, moving.id), list(page, "qualified").locator("[data-deal-id]").first(), "top");
  await expect(message(page, "The move wasn't saved. Check that Accountable is still running, then try again.")).toBeVisible();
  await expect(list(page, "new").locator(`[data-deal-id="${moving.id}"]`)).toBeVisible();
  expect(await order(page, "new")).toEqual(before);
  expect((await api<Deal>(`/deals/${moving.id}`)).stage).toBe("new");
});

test("+ on Negotiation adds a deal there, at the top (BRD-8)", async ({ page }) => {
  const organization = (await getOrganizations())[0];
  await page.goto("/pipeline");
  await page.getByRole("button", { name: "Add a deal at Negotiation" }).click();
  const form = dialog(page);
  await expect(form.getByRole("combobox", { name: "Stage" })).toHaveText("Negotiation");
  await expect(form.getByLabel("Probability (%)")).toHaveValue("75");
  await form.getByLabel("Name").fill("Warehouse scanners");
  await chooseRecord(page, "Organization", organization.name);
  await form.getByLabel("Value (USD)").fill("30000");
  await form.getByRole("button", { name: "Add deal" }).click();
  await expect(message(page, "Deal added.")).toBeVisible();

  const added = (await getDeals()).find((d) => d.name === "Warehouse scanners")!;
  await expect(list(page, "negotiation").locator("[data-deal-id]").first()).toHaveAttribute("data-deal-id", String(added.id));
  expect((await columnOrder("negotiation"))[0]).toBe(added.id);
});

test("clicking a card opens the deal (BRD-9)", async ({ page }) => {
  const deal = (await getBoard()).columns.find((c) => c.stage === "proposal")!.deals[0];
  await page.goto("/pipeline");
  await card(page, deal.id).click();
  await expect(page).toHaveURL(`/deals/${deal.id}`);
  await expect(page.getByRole("heading", { level: 1, name: deal.name })).toBeVisible();
});

/**
 * dnd-kit listens for the arrow keys from just after a card is picked up, so
 * as not to catch the Space that picked it up. A person always takes longer.
 */
async function pause(page: Page) {
  await page.waitForTimeout(100);
}

test("Space, an arrow key and Space move a card with the keyboard, and Escape cancels (BRD-10)", async ({ page }) => {
  const before = await columnOrder("new");
  await page.goto("/pipeline");

  // Escape puts it back.
  await card(page, before[0]).focus();
  await page.keyboard.press("Space");
  await expect(page.getByText(new RegExp(`^Picked up .*, in New, position 1 of ${before.length}\\.$`))).toBeAttached();
  await pause(page);
  await page.keyboard.press("ArrowDown");
  await expect(page.getByText(new RegExp(`is over New, position 2 of ${before.length}\\.$`))).toBeAttached();
  await page.keyboard.press("Escape");
  await expect(page.getByText(/^Move cancelled\./)).toBeAttached();
  expect(await order(page, "new")).toEqual(before);

  await card(page, before[0]).focus();
  await page.keyboard.press("Space");
  await expect(page.getByText(/^Picked up /)).toBeAttached();
  await pause(page);
  await page.keyboard.press("ArrowDown");
  // Wait for the move to register, as a person would before dropping.
  await expect(page.getByText(new RegExp(`is over New, position 2 of ${before.length}\\.$`))).toBeAttached();
  await page.keyboard.press("Space");
  await expect(page.getByText(new RegExp(`^Dropped .* in New, position 2 of ${before.length}\\.$`))).toBeAttached();
  const moved = [before[1], before[0], ...before.slice(2)];
  await expect.poll(() => columnOrder("new")).toEqual(moved);
  expect(await order(page, "new")).toEqual(moved);

  // Enter opens the deal.
  await card(page, before[0]).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(`/deals/${before[0]}`);
});
