import { describe, expect, it } from "vitest";
import { activitySchema, logActivitySchema } from "./schema";

const logged = { type: "call", description: "Walked through pricing.", occurred_at: "", follow_up_date: "" };
const edited = { ...logged, occurred_at: "2026-12-09T14:30", follow_up_done: false };

function messages(schema: typeof logActivitySchema | typeof activitySchema, input: unknown): Record<string, string> {
  const result = schema.safeParse(input);
  if (result.success) return {};
  return Object.fromEntries(result.error.issues.map((issue) => [issue.path.join("."), issue.message]));
}

describe("the activity forms' rules (spec 1.1)", () => {
  it("needs a description of up to 5,000 characters, trimmed", () => {
    expect(messages(logActivitySchema, { ...logged, description: "   " })).toEqual({ description: "Describe the activity." });
    expect(messages(logActivitySchema, { ...logged, description: "x".repeat(5001) })).toEqual({
      description: "Use 5,000 characters or fewer.",
    });
    expect(logActivitySchema.parse({ ...logged, description: "  Sent the quote. " }).description).toBe("Sent the quote.");
  });

  it("takes only a note, a call or an email", () => {
    expect(messages(logActivitySchema, { ...logged, type: "meeting" })).toHaveProperty("type");
    for (const type of ["note", "call", "email"]) expect(messages(logActivitySchema, { ...logged, type })).toEqual({});
  });

  it("keeps the follow-up date optional, blank meaning none", () => {
    expect(logActivitySchema.parse(logged).follow_up_date).toBeNull();
    expect(logActivitySchema.parse({ ...logged, follow_up_date: "2026-12-10" }).follow_up_date).toBe("2026-12-10");
  });

  it("lets When be left blank when logging, for now, but not when editing", () => {
    expect(messages(logActivitySchema, logged)).toEqual({});
    expect(messages(activitySchema, { ...edited, occurred_at: "" })).toEqual({ occurred_at: "Enter when it happened." });
    expect(messages(activitySchema, edited)).toEqual({});
  });
});
