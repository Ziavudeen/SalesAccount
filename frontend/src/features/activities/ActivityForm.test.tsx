import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { api } from "@/api/client";
import type { ActivityEntry } from "@/api/types";
import { renderAt } from "@/test/render";
import { ActivityForm } from "./ActivityForm";

afterEach(() => vi.restoreAllMocks());

const CALL: ActivityEntry = {
  kind: "activity",
  id: 88,
  type: "call",
  description: "Walked through pricing for 40 seats.",
  occurred_at: "2026-12-07T23:30:00Z",
  follow_up_date: "2026-12-10",
  follow_up_done: false,
  contact: null,
  deal: { id: 17, name: "Growth plan, 40 seats" },
  organization: { id: 3, name: "Harbor & Pine Logistics" },
};

function renderForm(activity: ActivityEntry = CALL) {
  const patch = vi.spyOn(api, "patch").mockResolvedValue(activity);
  const onClose = vi.fn();
  renderAt(<ActivityForm activity={activity} onClose={onClose} />, "/");
  return { patch, onClose };
}

describe("ActivityForm (ACT-2)", () => {
  it("shows every field, with When in local time", () => {
    renderForm();
    expect(screen.getByRole("radio", { name: "Call" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByLabelText(/Description/)).toHaveValue(CALL.description);
    expect(screen.getByLabelText(/When/)).toHaveValue("2026-12-07T15:30");
    expect(screen.getByLabelText("Follow-up date")).toHaveValue("2026-12-10");
    expect(screen.getByRole("checkbox", { name: "Done" })).not.toBeChecked();
  });

  it("sends only the fields that changed", async () => {
    const user = userEvent.setup();
    const { patch, onClose } = renderForm();
    await user.click(screen.getByRole("radio", { name: "Email" }));
    await user.click(screen.getByRole("checkbox", { name: "Done" }));
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(patch).toHaveBeenCalledWith("/activities/88", { type: "email", follow_up_done: true });
    expect(onClose).toHaveBeenCalled();
  });

  it("sends a changed time in UTC", async () => {
    const user = userEvent.setup();
    const { patch } = renderForm();
    const when = screen.getByLabelText(/When/);
    await user.clear(when);
    await user.type(when, "2026-12-08T09:00");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(patch).toHaveBeenCalledWith("/activities/88", { occurred_at: "2026-12-08T17:00:00.000Z" });
  });

  it("clears done with the follow-up date, and can't mark done without one", async () => {
    const user = userEvent.setup();
    const { patch } = renderForm({ ...CALL, follow_up_done: true });
    expect(screen.getByRole("checkbox", { name: "Done" })).toBeChecked();
    await user.clear(screen.getByLabelText("Follow-up date"));
    expect(screen.getByRole("checkbox", { name: "Done" })).not.toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Done" })).toBeDisabled();
    expect(screen.getByText("Only a follow-up can be marked done.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(patch).toHaveBeenCalledWith("/activities/88", { follow_up_date: null, follow_up_done: false });
  });

  it("closes without saving when nothing changed", async () => {
    const user = userEvent.setup();
    const { patch, onClose } = renderForm();
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(patch).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });
});
