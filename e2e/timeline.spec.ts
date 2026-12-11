import type { Locator, Page } from "@playwright/test";
import { api, expect, resetData, test } from "./fixtures";
import { dialog, getContacts, getDeals, message, today, type Deal } from "./helpers";

test.beforeEach(async () => {
  await resetData("sample");
});

type Entry = { kind: string; id: number; description?: string; follow_up_done?: boolean };

function timeline(page: Page): Locator {
  return page.getByRole("region", { name: "Timeline" });
}

/** One entry in the timeline, by its text. */
function entry(page: Page, text: string): Locator {
  return timeline(page).getByRole("listitem").filter({ hasText: text });
}

function tomorrow(): string {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

async function logActivity(page: Page, type: "Note" | "Call" | "Email", description: string, followUp?: string) {
  const form = timeline(page).getByRole("form", { name: "Log activity" });
  await form.getByRole("radio", { name: type }).click();
  await form.getByLabel("Description").fill(description);
  if (followUp) await form.getByLabel("Follow-up date").fill(followUp);
  await form.getByRole("button", { name: "Log activity" }).click();
  await expect(message(page, `${type} logged.`).last()).toBeVisible();
  await expect(form.getByLabel("Description")).toHaveValue("");
}

/** Today's entries, top to bottom. */
async function todaysTexts(page: Page): Promise<string[]> {
  return timeline(page).getByRole("region", { name: "Today" }).getByRole("listitem").allInnerTexts();
}

async function openDealWithContact(): Promise<Deal> {
  const deal = (await getDeals()).find((d) => d.contact && ["new", "qualified", "proposal", "negotiation"].includes(d.stage));
  if (!deal) throw new Error("No open deal with a main contact in the sample data");
  return deal;
}

test("a note, a call and an email logged on a contact show newest first under Today, with the follow-up (ACT-1, ACT-7)", async ({ page }) => {
  const contact = (await getContacts())[0];
  await page.goto(`/contacts/${contact.id}`);
  await logActivity(page, "Note", "Prefers email to calls.");
  await logActivity(page, "Call", "Walked through pricing for 40 seats.", tomorrow());
  await logActivity(page, "Email", "Sent the revised quote.");

  for (const pass of ["before", "after a reload"]) {
    if (pass !== "before") await page.reload();
    // Reading the list doesn't wait, so wait for the newest entry first.
    await expect(entry(page, "Sent the revised quote.")).toBeVisible();
    const texts = await todaysTexts(page);
    const at = (text: string) => texts.findIndex((t) => t.includes(text));
    expect(at("Sent the revised quote."), pass).toBeGreaterThanOrEqual(0);
    expect(at("Sent the revised quote."), pass).toBeLessThan(at("Walked through pricing"));
    expect(at("Walked through pricing"), pass).toBeLessThan(at("Prefers email to calls."));

    const call = entry(page, "Walked through pricing");
    await expect(call).toContainText("Follow-up on");
    await expect(call.getByRole("checkbox", { name: "Done" })).not.toBeChecked();
    await expect(entry(page, "Prefers email to calls.").getByRole("checkbox")).toHaveCount(0);
  }

  const logged = await api<Entry[]>(`/contacts/${contact.id}/timeline`);
  expect(logged.filter((e) => e.kind === "activity").slice(0, 3).map((e) => e.description)).toEqual([
    "Sent the revised quote.",
    "Walked through pricing for 40 seats.",
    "Prefers email to calls.",
  ]);
});

test("an activity logged on a deal shows on its main contact's timeline, with the deal's name linked (ACT-1, ACT-6)", async ({ page }) => {
  const deal = await openDealWithContact();
  await page.goto(`/deals/${deal.id}`);
  await logActivity(page, "Call", "Agreed the rollout dates.");
  await expect(entry(page, "Agreed the rollout dates.")).toBeVisible();
  // On the deal's own timeline, the deal isn't named again.
  await expect(entry(page, "Agreed the rollout dates.").getByRole("link", { name: deal.name })).toHaveCount(0);

  await page.goto(`/contacts/${deal.contact!.id}`);
  const item = entry(page, "Agreed the rollout dates.");
  await expect(item).toBeVisible();
  await item.getByRole("link", { name: deal.name }).click();
  await expect(page).toHaveURL(`/deals/${deal.id}`);
});

test("an activity can be edited, and deleting it asks first and removes only that one (ACT-2, DEL-6)", async ({ page }) => {
  const contact = (await getContacts())[1];
  const call = await api<Entry>("/activities", {
    method: "POST",
    body: JSON.stringify({ type: "call", contact_id: contact.id, description: "Left a voicemail." }),
  });
  const before = (await api<Entry[]>(`/contacts/${contact.id}/timeline`)).length;
  await page.goto(`/contacts/${contact.id}`);

  const item = entry(page, "Left a voicemail.");
  await item.hover();
  await item.getByRole("button", { name: "Edit this call" }).click();
  await dialog(page).getByLabel("Description").fill("Left a voicemail about the quote.");
  await dialog(page).getByRole("radio", { name: "Email" }).click();
  await dialog(page).getByRole("button", { name: "Save" }).click();
  await expect(message(page, "Changes saved.")).toBeVisible();
  await page.reload();
  const edited = entry(page, "Left a voicemail about the quote.");
  await expect(edited).toContainText("Email");

  await edited.hover();
  await edited.getByRole("button", { name: "Delete this email" }).click();
  const alert = page.getByRole("alertdialog");
  await expect(alert.getByRole("heading", { name: "Delete this email?" })).toBeVisible();
  await expect(alert).toContainText("This can't be undone.");
  await alert.getByRole("button", { name: "Cancel" }).click();
  await expect(edited).toBeVisible();

  await edited.getByRole("button", { name: "Delete this email" }).click();
  await alert.getByRole("button", { name: "Delete email" }).click();
  await expect(message(page, "Email deleted.")).toBeVisible();
  // The deleted entry exactly: on some days the sample data has its own "Left a voicemail about …" call.
  await expect(edited).toHaveCount(0);

  const after = await api<Entry[]>(`/contacts/${contact.id}/timeline`);
  expect(after).toHaveLength(before - 1);
  expect(after.some((e) => e.kind === "activity" && e.id === call.id)).toBe(false);
});

test("a follow-up can be marked done and not done in a timeline (ACT-4)", async ({ page }) => {
  const contact = (await getContacts())[2];
  const activity = await api<Entry>("/activities", {
    method: "POST",
    body: JSON.stringify({ type: "email", contact_id: contact.id, description: "Send the case study.", follow_up_date: today() }),
  });
  await page.goto(`/contacts/${contact.id}`);
  const done = entry(page, "Send the case study.").getByRole("checkbox", { name: "Done" });
  await expect(entry(page, "Send the case study.")).toContainText("Follow-up due today");

  await done.click();
  await expect(done).toBeChecked();
  await expect.poll(async () => (await api<Entry[]>(`/contacts/${contact.id}/timeline`)).find((e) => e.id === activity.id && e.kind === "activity")?.follow_up_done).toBe(true);
  await page.reload();
  await expect(done).toBeChecked();

  await done.click();
  await expect(done).not.toBeChecked();
  await expect.poll(async () => (await api<Entry[]>(`/contacts/${contact.id}/timeline`)).find((e) => e.id === activity.id && e.kind === "activity")?.follow_up_done).toBe(false);
});

test("a stage change shows on the deal and its main contact, with no edit or delete (ACT-5, ACT-8)", async ({ page }) => {
  const deal = await openDealWithContact();
  const to = deal.stage === "negotiation" ? "proposal" : "negotiation";
  const names: Record<string, string> = { new: "New", qualified: "Qualified", proposal: "Proposal", negotiation: "Negotiation" };
  await api(`/deals/${deal.id}`, { method: "PATCH", body: JSON.stringify({ stage: to }) });
  const text = `Moved from ${names[deal.stage]} to ${names[to]}`;

  await page.goto(`/deals/${deal.id}`);
  const onDeal = entry(page, text).first();
  await expect(onDeal).toBeVisible();
  await onDeal.hover();
  await expect(onDeal.getByRole("button")).toHaveCount(0);
  await expect(onDeal.getByRole("checkbox")).toHaveCount(0);

  await page.goto(`/contacts/${deal.contact!.id}`);
  const onContact = entry(page, text).filter({ has: page.getByRole("link", { name: deal.name }) }).first();
  await expect(onContact).toBeVisible();
  await expect(onContact.getByRole("button")).toHaveCount(0);
});
