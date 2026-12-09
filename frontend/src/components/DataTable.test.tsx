import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { renderAt } from "@/test/render";
import { DataTable, type DataColumn } from "./DataTable";

type Account = { id: number; name: string; city: string | null; value: number };

const CITIES = ["Lisbon", "Denver", "Osaka", "Leeds"];

/** 120 accounts: every tenth has no city, values in a shuffled order. */
const ACCOUNTS: Account[] = Array.from({ length: 120 }, (_, n) => ({
  id: n + 1,
  name: `Account ${String(n + 1).padStart(3, "0")}`,
  city: n % 10 === 0 ? null : CITIES[n % 4],
  value: ((n * 37) % 120) * 100,
}));

const COLUMNS: DataColumn<Account>[] = [
  { id: "name", header: "Name", value: (a) => a.name, sort: "text", searchable: true },
  { id: "city", header: "City", value: (a) => a.city, sort: "text", searchable: true },
  { id: "value", header: "Value", value: (a) => a.value, sort: "number", numeric: true },
];

function renderTable(path = "/accounts", rows: Account[] = ACCOUNTS) {
  return renderAt(
    <DataTable
      rows={rows}
      columns={COLUMNS}
      rowId={(a) => a.id}
      noun={{ one: "account", many: "accounts" }}
      defaultSort={{ id: "name", desc: false }}
      empty={<p>No accounts yet.</p>}
    />,
    path,
  );
}

/** The first cell of each body row. */
function names(): string[] {
  const table = screen.getByRole("table");
  return within(table)
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).getAllByRole("cell")[0].textContent ?? "");
}

function column(index: number): string[] {
  const table = screen.getByRole("table");
  return within(table)
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).getAllByRole("cell")[index].textContent ?? "");
}

function count(): string {
  return screen.getByTestId("result-count").textContent ?? "";
}

describe("DataTable", () => {
  it("shows 50 rows a page, with the count and next and previous (TBL-5)", async () => {
    const user = userEvent.setup();
    const { router } = renderTable();
    expect(count()).toBe("120 accounts");
    expect(names()).toHaveLength(50);
    expect(names()[0]).toBe("Account 001");
    expect(screen.getByText("1–50 of 120")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(names()[0]).toBe("Account 051");
    expect(screen.getByText("51–100 of 120")).toBeInTheDocument();
    expect(router.state.location.search).toBe("?page=2");

    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(names()).toHaveLength(20);
    expect(screen.getByText("101–120 of 120")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Previous" }));
    expect(names()[0]).toBe("Account 051");
  });

  it("searches as you type, in any listed field, ignoring capitals (TBL-2)", async () => {
    const user = userEvent.setup();
    renderTable();
    const search = screen.getByRole("searchbox", { name: "Search accounts" });

    await user.type(search, "account 01");
    expect(count()).toBe("10 accounts");
    expect(names()).toEqual(Array.from({ length: 10 }, (_, n) => `Account 0${10 + n}`));

    await user.clear(search);
    await user.type(search, "LISB");
    const lisbon = ACCOUNTS.filter((a) => a.city === "Lisbon").length;
    expect(count()).toBe(`${lisbon} accounts`);
    expect(column(1).every((city) => city === "Lisbon")).toBe(true);
    // No page controls once everything fits on one page.
    expect(screen.queryByRole("navigation", { name: "Pages" })).not.toBeInTheDocument();
  });

  it("goes back to the first page for a new search (TBL-5)", async () => {
    const user = userEvent.setup();
    const { router } = renderTable("/accounts?page=2");
    expect(names()[0]).toBe("Account 051");

    await user.type(screen.getByRole("searchbox"), "a");
    expect(names()[0]).toBe("Account 001");
    expect(router.state.location.search).toBe("?q=a");
  });

  it("says when nothing matches, with a button to clear the search", async () => {
    const user = userEvent.setup();
    renderTable();
    await user.type(screen.getByRole("searchbox"), "harbor");
    expect(screen.getByText("No accounts match 'harbor'")).toBeInTheDocument();
    expect(count()).toBe("0 accounts");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Clear search" }));
    expect(screen.getByRole("searchbox")).toHaveValue("");
    expect(count()).toBe("120 accounts");
  });

  it("sorts on heading clicks, ascending then descending (TBL-1)", async () => {
    const user = userEvent.setup();
    const { router } = renderTable();
    const nameHeading = screen.getByRole("columnheader", { name: /Name/ });
    const valueHeading = screen.getByRole("columnheader", { name: /Value/ });
    expect(nameHeading).toHaveAttribute("aria-sort", "ascending");
    expect(valueHeading).toHaveAttribute("aria-sort", "none");

    await user.click(within(valueHeading).getByRole("button"));
    expect(valueHeading).toHaveAttribute("aria-sort", "ascending");
    expect(nameHeading).toHaveAttribute("aria-sort", "none");
    expect(column(2).slice(0, 3)).toEqual(["0", "100", "200"]);
    expect(router.state.location.search).toBe("?sort=value&dir=asc");

    await user.click(within(valueHeading).getByRole("button"));
    expect(valueHeading).toHaveAttribute("aria-sort", "descending");
    expect(column(2).slice(0, 3)).toEqual(["11900", "11800", "11700"]);
    expect(router.state.location.search).toBe("?sort=value&dir=desc");

    await user.click(within(nameHeading).getByRole("button"));
    expect(names()[0]).toBe("Account 001");
  });

  it("puts empty values last in both directions (TBL-4)", async () => {
    const user = userEvent.setup();
    const few = ACCOUNTS.slice(0, 12); // cities: none, Denver, Osaka, Leeds, Lisbon, …, none at 11
    renderTable("/accounts", few);
    const cityHeading = screen.getByRole("columnheader", { name: /City/ });

    await user.click(within(cityHeading).getByRole("button"));
    expect(column(1).slice(-2)).toEqual(["", ""]);
    expect(column(1)[0]).toBe("Denver");

    await user.click(within(cityHeading).getByRole("button"));
    expect(column(1).slice(-2)).toEqual(["", ""]);
    expect(column(1)[0]).toBe("Osaka");
  });

  it("keeps the search, sort and page in the address", async () => {
    renderTable("/accounts?q=account&sort=value&dir=desc&page=2");
    expect(screen.getByRole("searchbox")).toHaveValue("account");
    expect(screen.getByRole("columnheader", { name: /Value/ })).toHaveAttribute("aria-sort", "descending");
    expect(screen.getByText("51–100 of 120")).toBeInTheDocument();
    expect(column(2)[0]).toBe("6900");
  });

  it("moves an address past the last page to the last page", async () => {
    const { router } = renderTable("/accounts?page=9");
    expect(names()[0]).toBe("Account 101");
    await waitFor(() => expect(router.state.location.search).toBe("?page=3"));
  });

  it("shows its empty state when there are no rows at all", () => {
    renderTable("/accounts", []);
    expect(screen.getByText("No accounts yet.")).toBeInTheDocument();
    expect(count()).toBe("0 accounts");
  });
});
