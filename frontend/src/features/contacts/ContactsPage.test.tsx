import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { keys } from "@/api/keys";
import { contact } from "@/test/data";
import { renderAt, testQueryClient } from "@/test/render";
import { ContactsPage } from "./ContactsPage";

const HARBOR = { id: 1, name: "Harbor & Pine Logistics" };
const KESTREL = { id: 2, name: "Kestrel Clinics" };

const CONTACTS = [
  contact(1, "Ana Silva", HARBOR, { status: "customer" }),
  contact(2, "Ben Ito", HARBOR, { status: "lead" }),
  contact(3, "Cara Diaz", KESTREL, { status: "customer" }),
  contact(4, "Dev Rao", null, { status: "qualified" }),
  contact(5, "Eli Moss", KESTREL, { status: "lead" }),
  contact(6, "Fay Lund", KESTREL, { status: "customer" }),
];

function renderPage(path = "/contacts") {
  const queryClient = testQueryClient();
  queryClient.setQueryData(keys.contactList, CONTACTS);
  return renderAt(<ContactsPage />, path, queryClient);
}

function names(): string[] {
  return within(screen.getByRole("table"))
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).getAllByRole("cell")[0].textContent ?? "");
}

describe("ContactsPage's status filter (TBL-6)", () => {
  it("shows each status with its count", () => {
    renderPage();
    const filter = screen.getByRole("radiogroup", { name: "Status" });
    expect(within(filter).getAllByRole("radio").map((chip) => chip.textContent)).toEqual(["All 6", "Leads 2", "Qualified 1", "Customers 3"]);
    expect(within(filter).getByRole("radio", { name: "All 6" })).toHaveAttribute("aria-checked", "true");
  });

  it("filters by status, keeping it in the address", async () => {
    const user = userEvent.setup();
    const { router } = renderPage();
    await user.click(screen.getByRole("radio", { name: "Customers 3" }));
    expect(names()).toEqual(["Ana Silva", "Cara Diaz", "Fay Lund"]);
    expect(screen.getByTestId("result-count")).toHaveTextContent("3 contacts");
    expect(router.state.location.search).toBe("?status=customer");

    await user.click(screen.getByRole("radio", { name: "All 6" }));
    expect(names()).toHaveLength(6);
    expect(router.state.location.search).toBe("");
  });

  it("works together with the search", async () => {
    const user = userEvent.setup();
    renderPage("/contacts?status=customer");
    expect(screen.getByRole("radio", { name: "Customers 3" })).toHaveAttribute("aria-checked", "true");
    await user.type(screen.getByRole("searchbox"), "kestrel");
    expect(names()).toEqual(["Cara Diaz", "Fay Lund"]);
    // The counts are of all contacts, whatever the search.
    expect(screen.getByRole("radio", { name: "Leads 2" })).toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: "Leads 2" }));
    expect(names()).toEqual(["Eli Moss"]);
  });

  it("says so when a status has no contacts", async () => {
    const queryClient = testQueryClient();
    queryClient.setQueryData(keys.contactList, CONTACTS.filter((c) => c.status !== "qualified"));
    renderAt(<ContactsPage />, "/contacts?status=qualified", queryClient);
    expect(screen.getByText("No qualified yet.")).toBeInTheDocument();
  });
});
