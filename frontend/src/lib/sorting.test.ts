import { describe, expect, it } from "vitest";
import { COMPARATORS, matchesSearch, sortRows, sortValue } from "./sorting";

describe("search (TBL-2)", () => {
  const fields = ["Harbor & Pine Logistics", "Logistics", "harborpine.example", null];

  it("matches any part of any listed field, ignoring capitals", () => {
    expect(matchesSearch(fields, "harbor")).toBe(true);
    expect(matchesSearch(fields, "PINE LOG")).toBe(true);
    expect(matchesSearch(fields, "pine.ex")).toBe(true);
    expect(matchesSearch(fields, "  istic ")).toBe(true);
    expect(matchesSearch(fields, "kestrel")).toBe(false);
  });

  it("matches everything when the search is empty", () => {
    expect(matchesSearch(fields, "")).toBe(true);
    expect(matchesSearch(fields, "   ")).toBe(true);
    expect(matchesSearch([null, undefined], "")).toBe(true);
  });

  it("never matches an empty field", () => {
    expect(matchesSearch([null, undefined, ""], "a")).toBe(false);
  });
});

describe("sorting (TBL-4)", () => {
  it("treats blank values as empty", () => {
    expect(sortValue(null)).toBeUndefined();
    expect(sortValue(undefined)).toBeUndefined();
    expect(sortValue("  ")).toBeUndefined();
    expect(sortValue(0)).toBe(0);
    expect(sortValue("a")).toBe("a");
  });

  it("sorts text ignoring capitals, with numbers in number order", () => {
    const names = ["beta", "Alpha", "alpha 10", "alpha 9"];
    expect([...names].sort(COMPARATORS.text)).toEqual(["Alpha", "alpha 9", "alpha 10", "beta"]);
  });

  it("sorts stages in pipeline order", () => {
    const stages = ["won", "new", "lost", "negotiation", "qualified", "proposal"];
    expect(sortRows(stages, (s) => s, "stage")).toEqual(["new", "qualified", "proposal", "negotiation", "won", "lost"]);
    expect(sortRows(stages, (s) => s, "stage", true)).toEqual(["lost", "won", "negotiation", "proposal", "qualified", "new"]);
  });

  it("sorts statuses as Lead, Qualified, Customer", () => {
    expect(sortRows(["customer", "lead", "qualified"], (s) => s, "status")).toEqual(["lead", "qualified", "customer"]);
  });

  it("puts empty values last in both directions", () => {
    const rows = [{ v: "b" }, { v: null }, { v: "a" }, { v: "" }, { v: "c" }];
    expect(sortRows(rows, (r) => r.v, "text").map((r) => r.v)).toEqual(["a", "b", "c", null, ""]);
    expect(sortRows(rows, (r) => r.v, "text", true).map((r) => r.v)).toEqual(["c", "b", "a", null, ""]);
  });

  it("sorts numbers and days", () => {
    expect(sortRows([30, 4, 100], (n) => n, "number")).toEqual([4, 30, 100]);
    expect(sortRows(["2027-01-15", "2026-12-08", "2026-12-31"], (d) => d, "date")).toEqual([
      "2026-12-08",
      "2026-12-31",
      "2027-01-15",
    ]);
  });

  it("keeps equal values in their original order", () => {
    const rows = [
      { id: 1, stage: "new" },
      { id: 2, stage: "won" },
      { id: 3, stage: "new" },
    ];
    expect(sortRows(rows, (r) => r.stage, "stage").map((r) => r.id)).toEqual([1, 3, 2]);
    expect(sortRows(rows, (r) => r.stage, "stage", true).map((r) => r.id)).toEqual([2, 1, 3]);
  });
});
