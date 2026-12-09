import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { keys } from "@/api/keys";
import type { Deal } from "@/api/types";
import { contact, contactDetail, deal, organization } from "@/test/data";
import { renderAt, testQueryClient } from "@/test/render";
import { ContactForm } from "./ContactForm";

const HARBOR = { id: 1, name: "Harbor & Pine Logistics" };
const KESTREL = { id: 2, name: "Kestrel Clinics" };
const ANA = contact(10, "Ana Silva", HARBOR);

function renderForm(deals: Deal[]) {
  const queryClient = testQueryClient();
  queryClient.setQueryData(keys.organizationList, [organization(1, HARBOR.name), organization(2, KESTREL.name)]);
  queryClient.setQueryData(keys.contact(ANA.id), contactDetail(ANA, deals));
  renderAt(<ContactForm open onOpenChange={() => {}} contact={ANA} />, "/", queryClient);
}

async function chooseOrganization(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(screen.getByRole("combobox", { name: "Organization" }));
  await user.click(screen.getByRole("option", { name }));
}

const mainOn = (id: number) => deal(id, `Deal ${id}`, HARBOR, { contact: { id: ANA.id, name: ANA.name } });

describe("ContactForm", () => {
  it("warns before a new organization removes them as main contact, with the deal count and organization (LNK-4)", async () => {
    const user = userEvent.setup();
    renderForm([mainOn(1), mainOn(2)]);
    const warning =
      "Ana Silva is the main contact on 2 deals at Harbor & Pine Logistics. Saving with a new organization removes them as main contact on those deals.";
    expect(screen.queryByText(warning)).not.toBeInTheDocument();

    await chooseOrganization(user, KESTREL.name);
    expect(screen.getByText(warning)).toBeInTheDocument();

    await chooseOrganization(user, "No organization");
    expect(screen.getByText(warning)).toBeInTheDocument();

    await chooseOrganization(user, HARBOR.name);
    expect(screen.queryByText(warning)).not.toBeInTheDocument();
  });

  it("says one deal in the singular", async () => {
    const user = userEvent.setup();
    renderForm([mainOn(1)]);
    await chooseOrganization(user, KESTREL.name);
    expect(
      screen.getByText(
        "Ana Silva is the main contact on 1 deal at Harbor & Pine Logistics. Saving with a new organization removes them as main contact on that deal.",
      ),
    ).toBeInTheDocument();
  });

  it("says nothing when they aren't main contact on any deals", async () => {
    const user = userEvent.setup();
    renderForm([]);
    await chooseOrganization(user, KESTREL.name);
    expect(screen.queryByText(/is the main contact on/)).not.toBeInTheDocument();
  });

  it("starts a new contact as a Lead (spec 1.1)", () => {
    const queryClient = testQueryClient();
    queryClient.setQueryData(keys.organizationList, [organization(1, HARBOR.name)]);
    renderAt(<ContactForm open onOpenChange={() => {}} organization={HARBOR} />, "/", queryClient);
    expect(screen.getByRole("combobox", { name: "Status" })).toHaveTextContent("Lead");
    expect(screen.getByRole("combobox", { name: "Organization" })).toHaveTextContent(HARBOR.name);
  });
});
