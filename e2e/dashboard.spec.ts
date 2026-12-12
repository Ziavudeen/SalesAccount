import type { Locator, Page } from "@playwright/test";
import { api, expect, resetData, test } from "./fixtures";
import { getContacts, getDeals, message, money, today, type Deal } from "./helpers";

test.beforeEach(async () => {
  await resetData("sample");
});

type Stage = Deal["stage"];
type Entry = { kind: "activity" | "stage_change"; id: number; occurred_at: string; description?: string; deal?: { name: string } | null };
type Dashboard = {
  today: string;
  monthly_target: number;
  months: { month: string; revenue_won: number; deals_won: number; deals_lost: number }[];
  open_pipeline: {
    deal_count: number;
    value: number;
    expected_value: number;
    by_stage: { stage: Stage; deal_count: number; value: number; expected_value: number }[];
  };
  funnel: { stages: { stage: Stage; deal_count: number; value: number }[]; lost: { deal_count: number; value: number } };
  recent_activity: Entry[];
  follow_ups: Record<"overdue" | "today" | "upcoming", Entry[]>;
};

const NAMES: Record<Stage, string> = { new: "New", qualified: "Qualified", proposal: "Proposal", negotiation: "Negotiation", won: "Won", lost: "Lost" };
const getDashboard = () => api<Dashboard>("/dashboard");

function scoreboard(page: Page): Locator {
  return page.getByRole("region", { name: "This month and revenue by month" });
}

function panel(page: Page, title: string): Locator {
  return page.getByRole("region", { name: title, exact: true });
}

/** A small figure on the scoreboard, or a figure panel's value, by its label. */
function smallFigure(page: Page, label: string): Locator {
  return scoreboard(page).locator("dl div").filter({ hasText: label }).locator("dd");
}

function stat(page: Page, label: string): Locator {
  return page.getByRole("region", { name: label, exact: true });
}

function group(page: Page, name: "Overdue" | "Due today" | "Upcoming"): Locator {
  return panel(page, "Follow-ups").getByRole("region", { name: new RegExp(`^${name} \\d+$`) });
}

function percentOf(revenue: number, target: number): string {
  return `${Math.round((revenue / target) * 100)}%`;
}

function daysLeft(day: string): number {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(year, month, 0).getDate() - date + 1;
}

function monthLong(day: string): string {
  const [year, month] = day.split("-").map(Number);
  return new Date(year, month - 1, 1).toLocaleString("en-US", { month: "long" });
}

/** Points at a chart's last month, partway up its plot. */
async function hoverLastMonth(page: Page, chart: Locator) {
  const tick = chart.locator(".recharts-xAxis-tick-labels text").last();
  await chart.scrollIntoViewIfNeeded();
  const box = (await tick.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y - 80);
}

test("the scoreboard, both charts, the pipeline visual and the funnel are there with sample data (DSH-1, DSH-3 to DSH-5)", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/Dashboard/);
  await expect(page.getByRole("heading", { name: "Dashboard", level: 1 })).toBeVisible();

  const revenue = scoreboard(page).getByRole("figure", { name: /^Revenue won by month/ });
  await expect(revenue.locator(".recharts-line")).toHaveCount(2);
  await expect(revenue.locator(".recharts-xAxis-tick-labels text")).toHaveCount(12);
  await expect(revenue.locator(".recharts-reference-line")).toBeVisible();
  await expect(revenue.getByText("so far")).toBeVisible();

  const bars = panel(page, "Deals won and lost").getByRole("figure");
  await expect(bars.locator(".recharts-xAxis-tick-labels text")).toHaveCount(12);
  expect(await bars.locator(".recharts-bar-rectangle path").count()).toBeGreaterThan(0);

  const pipeline = panel(page, "Open pipeline by stage");
  await expect(pipeline.getByRole("img", { name: /^Open value by stage/ }).locator("[data-stage]")).toHaveCount(4);
  await expect(pipeline.getByRole("img", { name: /^Expected revenue by stage/ }).locator("[data-stage]")).toHaveCount(4);

  const funnel = panel(page, "Sales funnel");
  await expect(funnel.getByRole("list", { name: "Steps" }).getByRole("listitem")).toHaveText([/^New/, /^Qualified/, /^Proposal/, /^Negotiation/, /^Won/]);
  await expect(funnel).toContainText("Lost along the way: 8 deals");
});

test("this month's figures and the open pipeline by stage match the API (DSH-2, DSH-4)", async ({ page }) => {
  const data = await getDashboard();
  const month = data.months[data.months.length - 1];
  await page.goto("/");

  await expect(scoreboard(page).getByRole("heading", { name: `Revenue won in ${monthLong(data.today)}` })).toBeVisible();
  await expect(scoreboard(page)).toContainText(`${money(month.revenue_won)} USD`);
  await expect(scoreboard(page)).toContainText(`${percentOf(month.revenue_won, data.monthly_target)}of target`);
  await expect(scoreboard(page)).toContainText(`of the ${money(data.monthly_target)} monthly target`);
  // The sample data's month is short of the target (SMP-3).
  await expect(smallFigure(page, "Still to go")).toHaveText(money(data.monthly_target - month.revenue_won));
  await expect(smallFigure(page, "Days left")).toHaveText(String(daysLeft(data.today)));

  await expect(stat(page, "Deals won this month")).toContainText(String(month.deals_won));
  await expect(stat(page, "Deals won this month")).toContainText(`Worth ${money(month.revenue_won)} USD`);
  await expect(stat(page, "Open pipeline")).toContainText(`${money(data.open_pipeline.value)} USD`);
  await expect(stat(page, "Open pipeline")).toContainText(`${data.open_pipeline.deal_count} open deals`);
  await expect(stat(page, "Expected revenue")).toContainText(`${money(data.open_pipeline.expected_value)} USD`);

  const keys = panel(page, "Open pipeline by stage").getByRole("listitem");
  await expect(keys).toHaveCount(4);
  for (const [index, stage] of data.open_pipeline.by_stage.entries()) {
    const key = keys.nth(index);
    await expect(key).toContainText(`${NAMES[stage.stage]}${stage.deal_count} deal`);
    await expect(key).toContainText(money(stage.value));
    await expect(key).toContainText(`Expected ${money(stage.expected_value)}`);
  }
  await expect(panel(page, "Open pipeline by stage")).toContainText(`${money(data.open_pipeline.value)} USD`);
});

test("changing the target to $80,000 changes progress and the target line at once, and after a reload (DSH-8, TGT-1)", async ({ page }) => {
  const data = await getDashboard();
  const revenue = data.months[data.months.length - 1].revenue_won;
  await page.goto("/");
  const line = scoreboard(page).locator(".recharts-reference-line");
  await expect(line).toContainText("$60k");

  await scoreboard(page).getByRole("button", { name: "Edit target" }).click();
  const form = page.getByRole("dialog", { name: "Edit target" });
  await expect(form.getByLabel("Monthly target (USD)")).toHaveValue("60,000");
  await form.getByLabel("Monthly target (USD)").fill("80000");
  await form.getByRole("button", { name: "Save" }).click();
  await expect(message(page, "Monthly target set to $80,000.")).toBeVisible();
  await expect(form).toBeHidden();

  for (const pass of ["at once", "after a reload"]) {
    if (pass !== "at once") await page.reload();
    await expect(scoreboard(page), pass).toContainText(`${percentOf(revenue, 80_000)}of target`);
    await expect(scoreboard(page), pass).toContainText("of the $80,000 monthly target");
    await expect(smallFigure(page, "Still to go"), pass).toHaveText(money(80_000 - revenue));
    await expect(line, pass).toContainText("$80k");
  }
  expect((await api<{ monthly_target: number }>("/settings")).monthly_target).toBe(80_000);
});

test("a target of nothing is refused in the form", async ({ page }) => {
  await page.goto("/");
  await scoreboard(page).getByRole("button", { name: "Edit target" }).click();
  const form = page.getByRole("dialog", { name: "Edit target" });
  await form.getByLabel("Monthly target (USD)").fill("0");
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form.getByText("Enter a target of at least $1.")).toBeVisible();
  expect((await api<{ monthly_target: number }>("/settings")).monthly_target).toBe(60_000);
});

test("winning a deal on the board raises this month's revenue and deals won (DSH-9)", async ({ page }) => {
  const before = (await getDashboard()).months.at(-1)!;
  const deal = (await getDeals()).find((d) => d.stage === "negotiation")!;
  await page.goto("/");
  await expect(smallFigure(page, "Days left")).toBeVisible();

  await page.getByRole("link", { name: "Pipeline" }).click();
  const from = page.locator(`[data-deal-id="${deal.id}"]`);
  const to = page.getByRole("list", { name: "Won deals" }).locator("[data-deal-id]").first();
  const a = (await from.boundingBox())!;
  const b = (await to.boundingBox())!;
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(a.x + a.width / 2 + 8, a.y + a.height / 2 + 8, { steps: 3 });
  await page.mouse.move(b.x + b.width / 2, b.y + 12, { steps: 15 });
  await page.mouse.move(b.x + b.width / 2, b.y + 10, { steps: 2 });
  await page.mouse.up();
  await expect(message(page, /^Moved to Won\./)).toBeVisible();

  await page.getByRole("link", { name: "Dashboard" }).click();
  const revenue = before.revenue_won + deal.value;
  await expect(scoreboard(page)).toContainText(`${money(revenue)} USD`);
  await expect(stat(page, "Deals won this month")).toContainText(`${before.deals_won + 1}Worth ${money(revenue)} USD`);
});

test("follow-ups in three groups; one logged for today is due today, and marking it done removes it until Undo (DSH-7, ACT-3, ACT-4)", async ({ page }) => {
  const data = await getDashboard();
  await page.goto("/");
  // SMP-3: 4 overdue, 3 due today, 6 in the next two weeks.
  for (const [name, key, count] of [
    ["Overdue", "overdue", 4],
    ["Due today", "today", 3],
    ["Upcoming", "upcoming", 6],
  ] as const) {
    expect(data.follow_ups[key]).toHaveLength(count);
    await expect(group(page, name).getByRole("listitem")).toHaveCount(count);
    await expect(group(page, name).getByRole("heading")).toHaveText(`${name} ${count}`);
  }
  await expect(group(page, "Overdue").getByRole("listitem").first()).toContainText(/\d+ days? overdue$/);
  await expect(group(page, "Due today").getByRole("listitem").first()).toContainText(/Due today$/);

  // Log one for today on a contact, then come back.
  const contact = (await getContacts())[0];
  await page.goto(`/contacts/${contact.id}`);
  const composer = page.getByRole("form", { name: "Log activity" });
  await composer.getByRole("radio", { name: "Call" }).click();
  await composer.getByLabel("Description").fill("Call back about the renewal terms.");
  await composer.getByLabel("Follow-up date").fill(today());
  await composer.getByRole("button", { name: "Log activity" }).click();
  await expect(message(page, "Call logged.")).toBeVisible();
  await page.getByRole("link", { name: "Dashboard" }).click();

  const row = group(page, "Due today").getByRole("listitem").filter({ hasText: "Call back about the renewal terms." });
  await expect(row).toContainText(contact.name);
  await expect(group(page, "Due today").getByRole("heading")).toHaveText("Due today 4");

  await row.getByRole("checkbox", { name: "Mark done" }).click();
  await expect(row).toHaveCount(0);
  await expect(group(page, "Due today").getByRole("heading")).toHaveText("Due today 3");
  const done = message(page, "Follow-up marked done.");
  await expect(done).toBeVisible();
  await expect.poll(async () => (await getDashboard()).follow_ups.today.length).toBe(3);

  await done.getByRole("button", { name: "Undo" }).click();
  await expect(row).toBeVisible();
  await expect(group(page, "Due today").getByRole("heading")).toHaveText("Due today 4");
  await expect.poll(async () => (await getDashboard()).follow_ups.today.length).toBe(4);
});

test("recent activity lists the 10 newest, a fresh stage change first, and leaves out a future-dated activity (DSH-6)", async ({ page }) => {
  const deal = (await getDeals()).find((d) => d.stage === "proposal")!;
  const contact = (await getContacts())[0];
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  await api("/activities", {
    method: "POST",
    body: JSON.stringify({ type: "note", contact_id: contact.id, description: "Planned for tomorrow.", occurred_at: tomorrow }),
  });
  await api(`/deals/${deal.id}`, { method: "PATCH", body: JSON.stringify({ stage: "negotiation", probability: 75 }) });

  await page.goto("/");
  const recent = panel(page, "Recent activity").getByRole("listitem");
  await expect(recent).toHaveCount(10);
  await expect(recent.first()).toContainText(`${deal.name} moved from Proposal to Negotiation`);
  await expect(recent.first()).toContainText(/Just now|min ago/);
  await expect(recent.first().getByRole("link", { name: deal.name })).toHaveAttribute("href", `/deals/${deal.id}`);
  await expect(panel(page, "Recent activity")).not.toContainText("Planned for tomorrow.");

  const times = await panel(page, "Recent activity")
    .locator("time")
    .evaluateAll((elements) => elements.map((e) => Date.parse(e.getAttribute("datetime")!)));
  expect(times).toHaveLength(10);
  expect([...times].sort((x, y) => y - x)).toEqual(times);
  const expected = (await getDashboard()).recent_activity.map((e) => e.occurred_at);
  expect(times).toEqual(expected.map((t) => Date.parse(t)));
});

test("hovering a chart shows its exact figures", async ({ page }) => {
  const data = await getDashboard();
  const month = data.months[data.months.length - 1];
  const longMonth = `${monthLong(data.today)} ${data.today.slice(0, 4)} so far`;
  await page.goto("/");

  const revenue = scoreboard(page).getByRole("figure", { name: /^Revenue won by month/ });
  await hoverLastMonth(page, revenue);
  const revenueTip = revenue.locator(".recharts-tooltip-wrapper");
  await expect(revenueTip).toContainText(longMonth);
  await expect(revenueTip).toContainText(`Revenue won${money(month.revenue_won)}`);
  await expect(revenueTip).toContainText(`Still to go${money(data.monthly_target - month.revenue_won)}`);

  const bars = panel(page, "Deals won and lost").getByRole("figure");
  await hoverLastMonth(page, bars);
  const barsTip = bars.locator(".recharts-tooltip-wrapper");
  await expect(barsTip).toContainText(longMonth);
  await expect(barsTip).toContainText(`Won${month.deals_won} deal`);
  await expect(barsTip).toContainText(`Lost${month.deals_lost} deal`);

  const negotiation = data.open_pipeline.by_stage.find((s) => s.stage === "negotiation")!;
  await panel(page, "Open pipeline by stage").getByRole("img", { name: /^Open value by stage/ }).locator("[data-stage='negotiation']").hover();
  await expect(page.getByRole("tooltip")).toContainText(`Negotiation${negotiation.deal_count} open deals`);
  await expect(page.getByRole("tooltip")).toContainText(`Value ${money(negotiation.value)}`);

  const won = data.funnel.stages.find((s) => s.stage === "won")!;
  await page.mouse.move(0, 0, { steps: 5 });
  await expect(page.getByRole("tooltip")).toHaveCount(0);
  await panel(page, "Sales funnel").locator("li[data-stage='won'] span[aria-hidden='true']").hover();
  await expect(page.getByRole("tooltip")).toContainText(`Reached Won${won.deal_count} deals, ${money(won.value)}`);
});
