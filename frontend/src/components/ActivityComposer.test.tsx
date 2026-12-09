import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { api } from "@/api/client";
import { renderAt } from "@/test/render";
import { ActivityComposer } from "./ActivityComposer";

afterEach(() => vi.restoreAllMocks());

function renderComposer(on: { kind: "contact" | "deal"; id: number } = { kind: "contact", id: 12 }) {
  const post = vi.spyOn(api, "post").mockResolvedValue({});
  renderAt(<ActivityComposer on={on} />, "/");
  return post;
}

describe("ActivityComposer", () => {
  it("logs a note on the contact, at the moment it's saved unless When is changed (ACT-1)", async () => {
    const user = userEvent.setup();
    const post = renderComposer();
    expect(screen.getByRole("radio", { name: "Note" })).toHaveAttribute("aria-checked", "true");
    await user.type(screen.getByLabelText("Description"), "Prefers email to calls.");
    await user.click(screen.getByRole("button", { name: "Log activity" }));
    expect(post).toHaveBeenCalledWith("/activities", {
      type: "note",
      description: "Prefers email to calls.",
      follow_up_date: null,
      contact_id: 12,
    });
    // Ready for the next one.
    expect(screen.getByLabelText("Description")).toHaveValue("");
  });

  it("logs a call on a deal with the time and follow-up date given", async () => {
    const user = userEvent.setup();
    const post = renderComposer({ kind: "deal", id: 17 });
    await user.click(screen.getByRole("radio", { name: "Call" }));
    expect(screen.getByLabelText("Description")).toHaveAttribute("placeholder", "What was said on the call?");
    await user.type(screen.getByLabelText("Description"), "Walked through pricing.");
    const when = screen.getByLabelText("When");
    await user.clear(when);
    await user.type(when, "2026-12-08T14:30");
    await user.type(screen.getByLabelText("Follow-up date"), "2026-12-10");
    await user.click(screen.getByRole("button", { name: "Log activity" }));
    expect(post).toHaveBeenCalledWith("/activities", {
      type: "call",
      description: "Walked through pricing.",
      follow_up_date: "2026-12-10",
      deal_id: 17,
      occurred_at: "2026-12-08T22:30:00.000Z",
    });
    // The type stays for the next one.
    expect(screen.getByRole("radio", { name: "Call" })).toHaveAttribute("aria-checked", "true");
  });

  it("won't log without a description", async () => {
    const user = userEvent.setup();
    const post = renderComposer();
    await user.click(screen.getByRole("button", { name: "Log activity" }));
    expect(await screen.findByText("Describe the activity.")).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });
});
