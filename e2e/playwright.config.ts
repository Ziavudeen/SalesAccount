import path from "node:path";
import { defineConfig } from "@playwright/test";
import { API_PORT, E2E_DIR, ROOT, TEST_DB_PATH, WEB_PORT, WEB_URL, isUsersDatabase } from "./env";

if (isUsersDatabase(TEST_DB_PATH)) {
  throw new Error("The end-to-end tests must not use the user's database.");
}

const env = {
  ACCOUNTABLE_TEST_MODE: "1",
  ACCOUNTABLE_API_PORT: String(API_PORT),
  ACCOUNTABLE_WEB_PORT: String(WEB_PORT),
  ACCOUNTABLE_DB_PATH: TEST_DB_PATH,
  PYTHONUNBUFFERED: "1",
};

export default defineConfig({
  testDir: E2E_DIR,
  testMatch: "*.spec.ts",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  forbidOnly: true,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [["list"]],
  outputDir: path.join(ROOT, "test-results"),
  globalSetup: path.join(E2E_DIR, "global-setup.ts"),
  use: {
    baseURL: WEB_URL,
    channel: "chrome",
    headless: true,
    viewport: { width: 1440, height: 900 },
    locale: "en-US",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "app", testIgnore: /speed\.spec\.ts/ },
    // The speed spec runs last, after everything else has passed.
    // No trace for it: recording one takes snapshots inside the page, which the timings would include.
    { name: "speed", testMatch: /speed\.spec\.ts/, dependencies: ["app"], use: { trace: "off" } },
  ],
  webServer: [
    {
      command: `uv run uvicorn --factory backend.main:create_app --host 127.0.0.1 --port ${API_PORT}`,
      cwd: ROOT,
      port: API_PORT,
      env,
      reuseExistingServer: false,
      timeout: 120_000,
      stdout: "ignore",
      stderr: "pipe",
    },
    {
      // Vite 8 refuses a second dev server for the same project unless told
      // otherwise, and the tests must run while `npm run dev` is open.
      command: "npm run dev --workspace frontend -- --bypass-lock",
      cwd: ROOT,
      port: WEB_PORT,
      env,
      reuseExistingServer: false,
      timeout: 120_000,
      stdout: "ignore",
      stderr: "pipe",
    },
  ],
});
