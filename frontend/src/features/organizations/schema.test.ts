import { describe, expect, it } from "vitest";
import { nameTaken, organizationSchema } from "./schema";

const valid = { name: "Harbor & Pine Logistics", website: "", industry: "", notes: "" };

function messages(input: unknown): Record<string, string> {
  const result = organizationSchema.safeParse(input);
  if (result.success) return {};
  return Object.fromEntries(result.error.issues.map((issue) => [issue.path.join("."), issue.message]));
}

describe("the organization form's rules (spec 1.1)", () => {
  it("needs a name of up to 200 characters, trimmed", () => {
    expect(messages({ ...valid, name: "  " })).toEqual({ name: "Enter the organization's name." });
    expect(messages({ ...valid, name: "x".repeat(201) })).toEqual({ name: "Use 200 characters or fewer." });
    expect(organizationSchema.parse({ ...valid, name: "  Kestrel Clinics " }).name).toBe("Kestrel Clinics");
  });

  it("keeps website, industry and notes optional, blank meaning none", () => {
    expect(organizationSchema.parse(valid)).toEqual({ name: valid.name, website: null, industry: null, notes: null });
    expect(messages({ ...valid, website: "x".repeat(301) })).toEqual({ website: "Use 300 characters or fewer." });
    expect(messages({ ...valid, industry: "x".repeat(101) })).toEqual({ industry: "Use 100 characters or fewer." });
    expect(messages({ ...valid, notes: "x".repeat(5001) })).toEqual({ notes: "Use 5,000 characters or fewer." });
    expect(messages({ ...valid, notes: "x".repeat(5000) })).toEqual({});
  });

  it("refuses a name another organization has, ignoring capitals", () => {
    const others = [
      { id: 1, name: "Harbor & Pine Logistics" },
      { id: 2, name: "Kestrel Clinics" },
    ];
    expect(nameTaken("harbor & pine LOGISTICS ", others)).toBe("There's already an organization called Harbor & Pine Logistics.");
    expect(nameTaken("Harbor & Pine Logistics", others, 1)).toBeNull();
    expect(nameTaken("Harbor and Pine", others)).toBeNull();
  });
});
