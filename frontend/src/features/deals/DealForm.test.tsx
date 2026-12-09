import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { keys } from "@/api/keys";
import { addDaysToDay, todayDay } from "@/lib/dates";
import { contact, deal, organization } from "@/test/data";
import { renderAt, testQueryClient } from "@/test/render";
import { DealForm, type DealPreset } from "./DealForm";

const HARBOR = { id: 1, name: "Harbor & Pine Logistics" };
const KESTREL = { id: 2, name: "Kestrel Clinics" };

function renderForm(props: { deal?: ReturnType<typeof deal>; preset?: DealPreset } = {}) {
  const queryClient = testQueryClient();
  queryClient.setQueryData(keys.organizationList, [organization(1, HARBOR.name), organization(2, KESTREL.name)]);
  queryClient.setQueryData(keys.contactList, [
    contact(10, "Ana Silva", HARBOR),
    contact(11, "Ben Ito", HARBOR),
    contact(20, "Cara Diaz", KESTREL),
    contact(30, "Dev Rao", null),
  ]);
  renderAt(<DealForm open onOpenChange={() => {}} {...props} />, "/", queryClient);
}

async function chooseStage(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(screen.getByRole("combobox", { name: "Stage" }));
  await user.click(screen.getByRole("option", { name }));
}

async function choose(user: ReturnType<typeof userEvent.setup>, field: string, name: string) {
  await user.click(screen.getByRole("combobox", { name: field }));
  await user.click(screen.getByRole("option", { name }));
}

describe("DealForm", () => {
  it("starts a new deal at New, 10%, closing in 30 days", () => {
    renderForm();
    expect(screen.getByRole("combobox", { name: "Stage" })).toHaveTextContent("New");
    expect(screen.getByLabelText("Probability (%)")).toHaveValue("10");
    expect(screen.getByLabelText("Expected close date")).toHaveValue(addDaysToDay(todayDay(), 30));
  });

  it("fills in the probability of the stage chosen (STG-4)", async () => {
    const user = userEvent.setup();
    renderForm();
    await chooseStage(user, "Proposal");
    expect(screen.getByLabelText("Probability (%)")).toHaveValue("50");
    await chooseStage(user, "Negotiation");
    expect(screen.getByLabelText("Probability (%)")).toHaveValue("75");

    // It can still be changed by hand while the deal is open.
    const probability = screen.getByLabelText("Probability (%)");
    expect(probability).not.toHaveAttribute("readonly");
    await user.clear(probability);
    await user.type(probability, "60");
    expect(probability).toHaveValue("60");
  });

  it("fixes Won at 100% and Lost at 0%, fills in today and relabels the date (STG-6, STG-7)", async () => {
    const user = userEvent.setup();
    renderForm({ deal: deal(5, "Growth plan, 40 seats", HARBOR, { stage: "proposal", probability: 40, close_date: "2027-01-15" }) });
    expect(screen.getByLabelText("Expected close date")).toHaveValue("2027-01-15");

    await chooseStage(user, "Won");
    const probability = screen.getByLabelText("Probability (%)");
    expect(probability).toHaveValue("100");
    expect(probability).toHaveAttribute("readonly");
    expect(screen.getByText("Always 100% for Won.")).toBeInTheDocument();
    expect(screen.queryByLabelText("Expected close date")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Close date")).toHaveValue(todayDay());

    await chooseStage(user, "Lost");
    expect(screen.getByLabelText("Probability (%)")).toHaveValue("0");
    expect(screen.getByText("Always 0% for Lost.")).toBeInTheDocument();

    // Back to an open stage: its usual probability, and the date is kept (STG-8).
    await chooseStage(user, "Qualified");
    expect(screen.getByLabelText("Probability (%)")).toHaveValue("25");
    expect(screen.getByLabelText("Probability (%)")).not.toHaveAttribute("readonly");
    expect(screen.getByLabelText("Expected close date")).toHaveValue(todayDay());
  });

  it("offers only the organization's contacts, once one is chosen, and clears the main contact when it changes (LNK-3)", async () => {
    const user = userEvent.setup();
    renderForm();
    const mainContact = screen.getByRole("combobox", { name: "Main contact" });
    expect(mainContact).toBeDisabled();
    expect(screen.getByText("Choose an organization first.")).toBeInTheDocument();

    await choose(user, "Organization", HARBOR.name);
    expect(mainContact).toBeEnabled();
    await user.click(mainContact);
    const listbox = screen.getByRole("listbox");
    expect(within(listbox).getAllByRole("option").map((o) => o.textContent)).toEqual(["No main contact", "Ana Silva", "Ben Ito"]);
    await user.click(within(listbox).getByRole("option", { name: "Ana Silva" }));
    expect(mainContact).toHaveTextContent("Ana Silva");

    await choose(user, "Organization", KESTREL.name);
    expect(mainContact).toHaveTextContent("No main contact");
    await user.click(mainContact);
    expect(within(screen.getByRole("listbox")).getAllByRole("option").map((o) => o.textContent)).toEqual(["No main contact", "Cara Diaz"]);
  });

  it("starts with the organization and contact it was added from (TBL-7)", () => {
    renderForm({ preset: { organization: HARBOR, contact: { id: 11, name: "Ben Ito" } } });
    expect(screen.getByRole("combobox", { name: "Organization" })).toHaveTextContent(HARBOR.name);
    expect(screen.getByRole("combobox", { name: "Main contact" })).toHaveTextContent("Ben Ito");
  });

  it("won't save without an organization (LNK-2)", async () => {
    const user = userEvent.setup();
    renderForm();
    await user.type(screen.getByLabelText("Name"), "Growth plan, 40 seats");
    await user.type(screen.getByLabelText("Value (USD)"), "48000");
    await user.click(screen.getByRole("button", { name: "Add deal" }));
    expect(await screen.findByText("Choose an organization.")).toBeInTheDocument();
  });
});
