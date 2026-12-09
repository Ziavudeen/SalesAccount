import { describe, expect, it } from "vitest";
import { dealSchema } from "./schema";

const valid = {
  name: "Growth plan, 40 seats",
  organization_id: 4,
  contact_id: null,
  stage: "proposal",
  value: "48000",
  probability: "50",
  close_date: "2026-12-20",
};

function messages(input: unknown): Record<string, string> {
  const result = dealSchema.safeParse(input);
  if (result.success) return {};
  return Object.fromEntries(result.error.issues.map((issue) => [issue.path.join("."), issue.message]));
}

describe("the deal form's rules (spec 1.1)", () => {
  it("reads a valid deal", () => {
    expect(dealSchema.parse(valid)).toEqual({ ...valid, value: 48_000, probability: 50 });
  });

  it("needs a name of up to 200 characters", () => {
    expect(messages({ ...valid, name: " " })).toEqual({ name: "Enter the deal's name." });
    expect(messages({ ...valid, name: "x".repeat(201) })).toEqual({ name: "Use 200 characters or fewer." });
  });

  it("needs an organization (LNK-2), and the main contact is optional", () => {
    expect(messages({ ...valid, organization_id: null })).toEqual({ organization_id: "Choose an organization." });
    expect(dealSchema.parse({ ...valid, contact_id: 7 }).contact_id).toBe(7);
  });

  it("takes the value in whole dollars from $0 to $100,000,000", () => {
    expect(dealSchema.parse({ ...valid, value: "$48,000" }).value).toBe(48_000);
    expect(dealSchema.parse({ ...valid, value: "0" }).value).toBe(0);
    expect(dealSchema.parse({ ...valid, value: "100000000" }).value).toBe(100_000_000);
    expect(messages({ ...valid, value: "" })).toEqual({ value: "Enter the value in US dollars." });
    expect(messages({ ...valid, value: "48000.50" })).toEqual({ value: "Enter the value in whole dollars, such as 48000." });
    expect(messages({ ...valid, value: "-5" })).toEqual({ value: "Enter the value in whole dollars, such as 48000." });
    expect(messages({ ...valid, value: "100000001" })).toEqual({ value: "Enter a value up to $100,000,000." });
  });

  it("takes the probability as a whole percent from 0 to 100", () => {
    expect(dealSchema.parse({ ...valid, probability: "0" }).probability).toBe(0);
    expect(dealSchema.parse({ ...valid, probability: "100" }).probability).toBe(100);
    for (const probability of ["", "101", "7.5", "-1", "ten"]) {
      expect(messages({ ...valid, probability })).toEqual({ probability: "Enter a whole percent from 0 to 100." });
    }
  });

  it("needs a close date and one of the six stages", () => {
    expect(messages({ ...valid, close_date: "" })).toEqual({ close_date: "Choose a close date." });
    for (const stage of ["new", "qualified", "proposal", "negotiation", "won", "lost"]) expect(messages({ ...valid, stage })).toEqual({});
    expect(Object.keys(messages({ ...valid, stage: "closed" }))).toEqual(["stage"]);
  });
});
