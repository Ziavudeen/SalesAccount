import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { routes } from "./routes";
import { renderRoutes } from "./test/render";

describe("App", () => {
  it("renders the rail with its five sections in order", () => {
    renderRoutes(routes, "/");
    const nav = screen.getByRole("navigation", { name: "Sections" });
    const links = within(nav).getAllByRole("link");
    expect(links.map((l) => l.textContent)).toEqual(["Dashboard", "Organizations", "Contacts", "Deals", "Pipeline"]);
    expect(within(nav).getByRole("link", { name: "Dashboard" })).toHaveAttribute("aria-current", "page");
  });

  it("names the screen in the tab title", async () => {
    renderRoutes(routes, "/deals");
    await waitFor(() => expect(document.title).toBe("Deals · Accountable"));
  });

  it("shows Page not found for an unknown address, with a link to the dashboard", async () => {
    renderRoutes(routes, "/nowhere");
    expect(screen.getByRole("heading", { level: 1, name: "Page not found" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to the dashboard" })).toHaveAttribute("href", "/");
    await waitFor(() => expect(document.title).toBe("Page not found · Accountable"));
  });
});
