import { chromium, type FullConfig } from "@playwright/test";
import { TEST_DB_PATH, WEB_URL, isUsersDatabase } from "./env";

export default async function globalSetup(_config: FullConfig) {
  const configured = process.env.ACCOUNTABLE_DB_PATH;
  for (const candidate of [TEST_DB_PATH, configured].filter(Boolean) as string[]) {
    if (isUsersDatabase(candidate)) {
      throw new Error(`Refusing to run: ${candidate} is the user's database.`);
    }
  }

  // Load the app once, so Vite's first compile doesn't count against a test.
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage();
    await page.goto(WEB_URL);
    await page.getByRole("navigation", { name: "Sections" }).waitFor({ timeout: 60_000 });
    for (const section of ["/organizations", "/contacts", "/deals", "/pipeline"]) {
      await page.goto(WEB_URL + section);
      await page.getByRole("navigation", { name: "Sections" }).waitFor({ timeout: 60_000 });
    }
  } finally {
    await browser.close();
  }
}
