import { resetData, test } from "./fixtures";

test("profile opening", async ({ page }) => {
  test.setTimeout(180_000);
  await resetData("large");
  const which = process.env.WHICH ?? "Dashboard";
  const ready = which === "Dashboard" ? "section[aria-labelledby='recent-activity'] li" : which === "Pipeline" ? "[data-deal-id]" : "main table tbody tr";
  await page.goto("/not-a-screen");
  await page.getByRole("heading", { name: "Page not found" }).waitFor();
  await page.getByRole("navigation", { name: "Sections" }).getByRole("link", { name: which }).click();
  await page.locator(ready).first().waitFor();
  await page.goto("/not-a-screen");
  await page.getByRole("heading", { name: "Page not found" }).waitFor();
  await page.waitForTimeout(300);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Profiler.enable");
  await cdp.send("Profiler.setSamplingInterval", { interval: 100 });
  const link = page.getByRole("navigation", { name: "Sections" }).getByRole("link", { name: which });
  const box = (await link.boundingBox())!;
  await cdp.send("Profiler.start");
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForFunction((sel) => !!document.querySelector(sel), ready, { polling: 200 });
  await page.waitForTimeout(200);
  const { profile } = await cdp.send("Profiler.stop");
  const nodes = new Map(profile.nodes.map((n) => [n.id, n]));
  const parent = new Map<number, number>();
  for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
  const selfUs = new Map<number, number>();
  profile.samples!.forEach((id, i) => selfUs.set(id, (selfUs.get(id) ?? 0) + profile.timeDeltas![i]));
  const inclusive = new Map<string, number>();
  const key = (id: number) => {
    const f = nodes.get(id)!.callFrame;
    return `${f.functionName || "(anon)"} @ ${f.url.split("/").pop()?.split("?")[0]}:${f.lineNumber}`;
  };
  for (const [id, us] of selfUs) {
    const seen = new Set<string>();
    for (let cur: number | undefined = id; cur !== undefined; cur = parent.get(cur)) {
      const k = key(cur);
      if (seen.has(k)) continue;
      seen.add(k);
      inclusive.set(k, (inclusive.get(k) ?? 0) + us);
    }
  }
  const skip = /^\(root\)|^\(program\)|^\(idle\)|react-dom_client|react_jsx|runWithFiberInDEV|^run @|^\(anon\) @ :-1|jsx-runtime|react-CeEcu50|captureSnapshot|visitNode|visitChild/;
  for (const [k, us] of [...inclusive.entries()].filter(([k]) => !skip.test(k)).sort((x, y) => y[1] - x[1]).slice(0, 40)) console.log("INCL", Math.round(us / 1000), k);
  await resetData("sample");
});
