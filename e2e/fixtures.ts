import { test as base, expect } from "@playwright/test";
import { API_URL } from "./env";

const LOCAL_HOSTS = new Set(["127.0.0.1", "localhost", "[::1]"]);

type Guard = {
  errors: string[];
  outside: string[];
  allowed: RegExp[];
};

type Fixtures = {
  guard: Guard;
  /** Allow one console error the test provokes on purpose, such as a 404. */
  allowConsoleError: (pattern: RegExp) => void;
};

/**
 * Every test fails on a console error and on any request that leaves the computer.
 */
export const test = base.extend<Fixtures>({
  guard: async ({}, use) => {
    await use({ errors: [], outside: [], allowed: [] });
  },
  allowConsoleError: async ({ guard }, use) => {
    await use((pattern) => guard.allowed.push(pattern));
  },
  page: async ({ page, guard }, use) => {
    page.on("console", (message) => {
      if (message.type() !== "error") return;
      const where = message.location()?.url ?? "";
      guard.errors.push(`${message.text()}${where ? ` (at ${where})` : ""}`);
    });
    page.on("pageerror", (error) => guard.errors.push(`Uncaught: ${error.message}`));
    page.on("request", (request) => {
      const url = new URL(request.url());
      if (!["http:", "https:", "ws:", "wss:"].includes(url.protocol)) return;
      if (!LOCAL_HOSTS.has(url.hostname)) guard.outside.push(request.url());
    });

    await use(page);

    const unexpected = guard.errors.filter((e) => !guard.allowed.some((p) => p.test(e)));
    expect(unexpected, "console errors").toEqual([]);
    expect(guard.outside, "requests that left the computer").toEqual([]);
  },
});

export { expect };

/** Reset the test database to the sample data or the large set. */
export async function resetData(size: "sample" | "large" = "sample"): Promise<void> {
  const reply = await fetch(`${API_URL}/api/test/reset`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ size }),
  });
  if (!reply.ok) throw new Error(`Couldn't reset the test data: ${reply.status} ${await reply.text()}`);
}

/** Read from the test backend directly, to check figures against the API. */
export async function api<T = unknown>(path: string, init?: RequestInit): Promise<T> {
  const reply = await fetch(`${API_URL}/api${path}`, {
    ...init,
    headers: { "content-type": "application/json", ...(init?.headers ?? {}) },
  });
  if (!reply.ok) throw new Error(`${init?.method ?? "GET"} ${path}: ${reply.status} ${await reply.text()}`);
  if (reply.status === 204) return undefined as T;
  return (await reply.json()) as T;
}
