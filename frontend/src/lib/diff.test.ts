import { describe, expect, it } from "vitest";
import { changedFields, hasChanges } from "./diff";

const deal = {
  name: "Growth plan, 40 seats",
  organization_id: 4,
  contact_id: null as number | null,
  stage: "proposal",
  value: 48_000,
  probability: 50,
  close_date: "2026-12-20",
};

describe("changed fields for an edit", () => {
  it("sends nothing when nothing changed", () => {
    expect(changedFields(deal, { ...deal })).toEqual({});
    expect(hasChanges(changedFields(deal, { ...deal }))).toBe(false);
  });

  it("sends only the fields that changed", () => {
    expect(changedFields(deal, { ...deal, value: 52_000 })).toEqual({ value: 52_000 });
    expect(changedFields(deal, { ...deal, stage: "negotiation", probability: 75 })).toEqual({
      stage: "negotiation",
      probability: 75,
    });
    expect(hasChanges(changedFields(deal, { ...deal, value: 52_000 }))).toBe(true);
  });

  it("sends a field that was cleared or set", () => {
    expect(changedFields(deal, { ...deal, contact_id: 7 })).toEqual({ contact_id: 7 });
    expect(changedFields({ ...deal, contact_id: 7 }, deal)).toEqual({ contact_id: null });
  });

  it("treats blank text and an empty value as the same", () => {
    const contact = { name: "Ana Silva", email: null as string | null, phone: "555-0100" };
    expect(changedFields(contact, { ...contact, email: "" })).toEqual({});
    expect(changedFields(contact, { ...contact, email: "  " })).toEqual({});
    expect(changedFields(contact, { ...contact, phone: "" })).toEqual({ phone: "" });
  });

  it("notices zero and false as values", () => {
    expect(changedFields({ value: 500 }, { value: 0 })).toEqual({ value: 0 });
    expect(changedFields({ follow_up_done: true }, { follow_up_done: false })).toEqual({ follow_up_done: false });
  });
});
