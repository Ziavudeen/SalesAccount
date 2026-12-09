import { describe, expect, it } from "vitest";
import { contactSchema } from "./schema";

const valid = { name: "Ana Silva", email: "", phone: "", job_title: "", organization_id: null, status: "lead" };

function messages(input: unknown): Record<string, string> {
  const result = contactSchema.safeParse(input);
  if (result.success) return {};
  return Object.fromEntries(result.error.issues.map((issue) => [issue.path.join("."), issue.message]));
}

describe("the contact form's rules (spec 1.1)", () => {
  it("needs a name of up to 200 characters", () => {
    expect(messages({ ...valid, name: "" })).toEqual({ name: "Enter the contact's name." });
    expect(messages({ ...valid, name: "x".repeat(201) })).toEqual({ name: "Use 200 characters or fewer." });
  });

  it("allows no organization (LNK-1), with blank fields meaning none", () => {
    expect(contactSchema.parse(valid)).toEqual({
      name: "Ana Silva",
      email: null,
      phone: null,
      job_title: null,
      organization_id: null,
      status: "lead",
    });
    expect(contactSchema.parse({ ...valid, organization_id: 4 }).organization_id).toBe(4);
  });

  it("needs an email to look like one", () => {
    expect(messages({ ...valid, email: "ana" })).toEqual({ email: "Enter an email address, such as ana@example.com." });
    expect(messages({ ...valid, email: "ana@example" })).toEqual({ email: "Enter an email address, such as ana@example.com." });
    expect(contactSchema.parse({ ...valid, email: " ana.silva@harborpine.example " }).email).toBe("ana.silva@harborpine.example");
  });

  it("limits phone to 50 characters and job title to 200", () => {
    expect(messages({ ...valid, phone: "1".repeat(51) })).toEqual({ phone: "Use 50 characters or fewer." });
    expect(messages({ ...valid, job_title: "x".repeat(201) })).toEqual({ job_title: "Use 200 characters or fewer." });
  });

  it("takes only the three statuses", () => {
    for (const status of ["lead", "qualified", "customer"]) expect(messages({ ...valid, status })).toEqual({});
    expect(Object.keys(messages({ ...valid, status: "partner" }))).toEqual(["status"]);
  });
});
