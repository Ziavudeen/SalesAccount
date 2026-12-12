import type { Page } from "@playwright/test";
import { expect, resetData, test } from "./fixtures";
import { getContacts, resultCount, rows, searchBox } from "./helpers";

// PERF-1 with the large set (SMP-5): opening each screen from the rail, a
// search, a sort and a pipeline move each update the page in under 200 ms,
// as the median of five. Times are taken inside the page, from the event that
// starts the action to the first frame that shows the result (Risk 11).

const LIMIT = 200;
const RUNS = 5;

test.beforeAll(async () => {
  await resetData("large");
});

test.afterAll(async () => {
  await resetData("sample");
});

/** What the page shows once the action is done. */
type Ready = {
  path?: string;
  present?: string;
  absent?: string;
  /** The text of this element has changed from `from`. */
  changed?: { selector: string; from: string };
  /** A column's header count has changed from `from`. */
  columnCount?: { stage: string; from: string };
};

/**
 * Starts the clock at the next `event` in the page and stops it at the first
 * frame in which `ready` holds. Resolves with the milliseconds between.
 */
async function arm(page: Page, event: "click" | "input" | "pointerup", ready: Ready): Promise<void> {
  await page.evaluate(
    ({ event, ready }) => {
      const holds = () => {
        if (ready.path && location.pathname !== ready.path) return false;
        if (ready.present && !document.querySelector(ready.present)) return false;
        if (ready.absent && document.querySelector(ready.absent)) return false;
        if (ready.changed) {
          const element = document.querySelector(ready.changed.selector);
          if (!element || element.textContent === ready.changed.from) return false;
        }
        if (ready.columnCount) {
          const title = [...document.querySelectorAll("header h2")].find((h) => h.textContent === ready.columnCount!.stage);
          const count = title?.closest("header")?.querySelector("span[aria-label$='deals']");
          if (!count || count.textContent === ready.columnCount.from) return false;
        }
        return true;
      };
      const w = window as unknown as { speed: Promise<number> };
      w.speed = new Promise((resolve) => {
        document.addEventListener(
          event,
          () => {
            const start = performance.now();
            const frame = () => (holds() ? resolve(performance.now() - start) : requestAnimationFrame(frame));
            requestAnimationFrame(frame);
          },
          { once: true, capture: true },
        );
      });
    },
    { event, ready },
  );
}

async function measured(page: Page): Promise<number> {
  return page.evaluate(() => (window as unknown as { speed: Promise<number> }).speed);
}

function median(times: number[]): number {
  const sorted = [...times].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

function report(what: string, times: number[]): number {
  const middle = median(times);
  test.info().annotations.push({ type: "speed", description: `${what}: median ${Math.round(middle)} ms of ${times.map(Math.round).join(", ")}` });
  console.log(`SPEED ${what}: median ${Math.round(middle)} ms (${times.map(Math.round).join(", ")})`);
  return middle;
}

// The dashboard counts as shown with its figures and lists; its two charts are
// drawn in the frame after (PERF-1).
const SCREENS = [
  { link: "Dashboard", path: "/", present: "section[aria-labelledby='recent-activity'] li" },
  { link: "Organizations", path: "/organizations", present: "main table tbody tr" },
  { link: "Contacts", path: "/contacts", present: "main table tbody tr" },
  { link: "Deals", path: "/deals", present: "main table tbody tr" },
  { link: "Pipeline", path: "/pipeline", present: "[data-deal-id]" },
];

for (const screen of SCREENS) {
  test(`${screen.link} shows its data within 200 ms of opening it from the rail`, async ({ page }) => {
    const times: number[] = [];
    for (let run = 0; run < RUNS; run++) {
      // Start from a screen with no data, so nothing is cached.
      await page.goto("/not-a-screen");
      await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
      await arm(page, "click", { path: screen.path, present: screen.present });
      await page.getByRole("navigation", { name: "Sections" }).getByRole("link", { name: screen.link }).click();
      times.push(await measured(page));
    }
    expect(report(`open ${screen.link}`, times)).toBeLessThan(LIMIT);
  });
}

test("a search on 1,500 contacts updates within 200 ms", async ({ page }) => {
  const contacts = await getContacts();
  expect(contacts.length).toBeGreaterThanOrEqual(1_500);
  const times: number[] = [];
  for (let run = 0; run < RUNS; run++) {
    await page.goto("/contacts");
    await expect(rows(page).first()).toBeVisible();
    const before = (await resultCount(page).textContent()) ?? "";
    const term = contacts[run * 211].name.split(" ").at(-1)!;
    await arm(page, "input", { changed: { selector: "[data-testid='result-count']", from: before } });
    await searchBox(page).fill(term);
    times.push(await measured(page));
    await expect(rows(page).first()).toContainText(term);
  }
  expect(report("search contacts", times)).toBeLessThan(LIMIT);
});

test("a sort of 2,000 deals takes under 200 ms", async ({ page }) => {
  const times: number[] = [];
  for (let run = 0; run < RUNS; run++) {
    await page.goto("/deals");
    await expect(rows(page).first()).toBeVisible();
    const before = (await rows(page).first().textContent()) ?? "";
    await arm(page, "click", { changed: { selector: "main table tbody tr", from: before } });
    await page.getByRole("columnheader", { name: "Value", exact: true }).getByRole("button").click();
    times.push(await measured(page));
    await expect(page.getByRole("columnheader", { name: "Value", exact: true })).toHaveAttribute("aria-sort", "ascending");
  }
  expect(report("sort deals", times)).toBeLessThan(LIMIT);
});

test("a pipeline move updates the card and the figures within 200 ms", async ({ page }) => {
  await page.goto("/pipeline");
  const qualified = page.getByRole("list", { name: "Qualified deals" });
  const proposal = page.getByRole("list", { name: "Proposal deals" });
  await expect(qualified.locator("[data-deal-id]").first()).toBeVisible();
  const proposalCount = page.getByRole("region", { name: "Proposal", exact: true }).locator("header span[aria-label$='deals']");

  const times: number[] = [];
  for (let run = 0; run < RUNS; run++) {
    const from = qualified.locator("[data-deal-id]").first();
    const id = await from.getAttribute("data-deal-id");
    const to = proposal.locator("[data-deal-id]").first();
    const count = (await proposalCount.textContent()) ?? "";
    const a = (await from.boundingBox())!;
    const b = (await to.boundingBox())!;
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
    await page.mouse.down();
    await page.mouse.move(a.x + a.width / 2 + 8, a.y + a.height / 2 + 8, { steps: 3 });
    await page.mouse.move(b.x + b.width / 2, b.y + 12, { steps: 15 });
    await page.mouse.move(b.x + b.width / 2, b.y + 10, { steps: 2 });
    await arm(page, "pointerup", {
      present: `[aria-label='Proposal deals'] [data-deal-id='${id}']`,
      absent: `[aria-label='Qualified deals'] [data-deal-id='${id}']`,
      columnCount: { stage: "Proposal", from: count },
    });
    await page.mouse.up();
    times.push(await measured(page));
    // Let the move save and the board refresh before the next one.
    await expect(proposalCount).toHaveText(String(Number(count) + 1));
    await page.waitForLoadState("networkidle");
  }
  expect(report("pipeline move", times)).toBeLessThan(LIMIT);
});
