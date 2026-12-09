import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { ActivityEntry, StageChangeEntry, TimelineEntry } from "@/api/types";
import { renderAt } from "@/test/render";
import { Timeline } from "./Timeline";

const DEAL = { id: 17, name: "Growth plan, 40 seats" };
const TODAY = "2026-12-09";

function activity(id: number, occurred_at: string, extra: Partial<ActivityEntry> = {}): ActivityEntry {
  return {
    kind: "activity",
    id,
    type: "call",
    description: `Activity ${id}`,
    occurred_at,
    follow_up_date: null,
    follow_up_done: false,
    contact: { id: 1, name: "Ana Silva" },
    deal: null,
    organization: null,
    ...extra,
  };
}

function stageChange(id: number, occurred_at: string): StageChangeEntry {
  return { kind: "stage_change", id, from_stage: "proposal", to_stage: "negotiation", occurred_at, deal: DEAL, organization: null };
}

// Times in UTC; the tests run in Los Angeles, 8 hours behind.
const ENTRIES: TimelineEntry[] = [
  activity(3, "2026-12-09T18:00:00Z", { follow_up_date: "2026-12-10" }),
  stageChange(9, "2026-12-08T20:00:00Z"),
  activity(2, "2026-12-08T17:00:00Z", { deal: DEAL, contact: null, type: "email" }),
  activity(1, "2026-12-03T17:00:00Z", { type: "note" }),
];

function renderTimeline(showDeals = true) {
  renderAt(
    <Timeline entries={ENTRIES} showDeals={showDeals} today={TODAY} onEdit={vi.fn()} onDelete={vi.fn()} onDoneChange={vi.fn()} />,
    "/",
  );
}

describe("Timeline", () => {
  it("puts the entries, newest first, under day headings (ACT-7)", () => {
    renderTimeline();
    expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(["Today", "Yesterday", "Thursday, December 3"]);
    const yesterday = screen.getByRole("region", { name: "Yesterday" });
    expect(within(yesterday).getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      expect.stringContaining("Moved from Proposal to Negotiation"),
      expect.stringContaining("Activity 2"),
    ]);
  });

  it("gives activities Edit, Delete and a Done box for a follow-up, and stage changes no controls (ACT-8)", () => {
    renderTimeline();
    const today = screen.getByRole("region", { name: "Today" });
    expect(within(today).getByRole("button", { name: "Edit this call" })).toBeInTheDocument();
    expect(within(today).getByRole("button", { name: "Delete this call" })).toBeInTheDocument();
    expect(within(today).getByRole("checkbox", { name: "Done" })).not.toBeChecked();
    expect(within(today).getByText("Follow-up on Thu, Dec 10")).toBeInTheDocument();

    const change = screen.getByText("Moved from Proposal to Negotiation").closest("li")!;
    expect(within(change).queryAllByRole("button")).toHaveLength(0);
    expect(within(change).queryByRole("checkbox")).not.toBeInTheDocument();
  });

  it("shows a deal's name as a link on a contact's timeline (ACT-6)", () => {
    renderTimeline(true);
    const links = screen.getAllByRole("link", { name: DEAL.name });
    expect(links).toHaveLength(2);
    for (const link of links) expect(link).toHaveAttribute("href", "/deals/17");
  });

  it("leaves the deal's name out on the deal's own timeline", () => {
    renderTimeline(false);
    expect(screen.queryByRole("link", { name: DEAL.name })).not.toBeInTheDocument();
  });
});
