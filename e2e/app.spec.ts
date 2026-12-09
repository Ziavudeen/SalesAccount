import { expect, resetData, test } from "./fixtures";

test.beforeAll(async () => {
  await resetData("sample");
});

const SECTIONS = [
  { name: "Dashboard", path: "/" },
  { name: "Organizations", path: "/organizations" },
  { name: "Contacts", path: "/contacts" },
  { name: "Deals", path: "/deals" },
  { name: "Pipeline", path: "/pipeline" },
];

test("/ opens the dashboard (DSH-1)", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();
});

test("the rail has the five sections in order, and each opens its screen, shows as current and names the tab", async ({ page }) => {
  await page.goto("/");
  const rail = page.getByRole("navigation", { name: "Sections" });
  await expect(rail.getByRole("link")).toHaveText(SECTIONS.map((s) => s.name));

  for (const section of SECTIONS) {
    await rail.getByRole("link", { name: section.name }).click();
    await expect(page).toHaveURL(section.path);
    await expect(page.getByRole("heading", { level: 1, name: section.name })).toBeVisible();
    await expect(page).toHaveTitle(`${section.name} · Accountable`);
    await expect(rail.getByRole("link", { name: section.name })).toHaveAttribute("aria-current", "page");
    await expect(rail.locator('[aria-current="page"]')).toHaveCount(1);
  }
});

test("an unknown address shows Page not found, with a link back to the dashboard", async ({ page }) => {
  await page.goto("/nowhere/at-all");
  await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
  await expect(page).toHaveTitle("Page not found · Accountable");
  // The rail is still there, with no section marked current.
  await expect(page.getByRole("navigation", { name: "Sections" }).locator('[aria-current="page"]')).toHaveCount(0);

  await page.getByRole("link", { name: "Go to the dashboard" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();
  await expect(page).toHaveTitle("Dashboard · Accountable");
});

test("the three fonts load from the app, and nothing is fetched from outside (RUN-2)", async ({ page }) => {
  const fontRequests: string[] = [];
  page.on("request", (request) => {
    if (request.resourceType() === "font") fontRequests.push(request.url());
  });
  await page.goto("/");
  const loaded = await page.evaluate(async () => {
    const faces = await Promise.all([
      document.fonts.load('600 16px "Instrument Sans Variable"'),
      document.fonts.load('italic 22px "Instrument Serif"'),
      document.fonts.load('600 16px "JetBrains Mono Variable"'),
    ]);
    return faces.map((f) => f.length);
  });
  expect(loaded.every((n) => n > 0)).toBe(true);
  expect(fontRequests.length).toBeGreaterThanOrEqual(3);
  for (const url of fontRequests) expect(new URL(url).hostname).toBe("127.0.0.1");

  const bodyFont = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
  expect(bodyFont).toContain("Instrument Sans");
});
