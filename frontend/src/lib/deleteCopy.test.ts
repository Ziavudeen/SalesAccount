import { describe, expect, it } from "vitest";
import { activityDeleteCopy, contactDeleteCopy, dealDeleteCopy, organizationDeleteCopy } from "./deleteCopy";

const ORG = "Harbor & Pine Logistics";

describe("delete dialogs (spec 2.8)", () => {
  it("says an organization with deals can't be deleted yet (DEL-2)", () => {
    expect(organizationDeleteCopy(ORG, { deal_count: 3, contact_count: 4 })).toEqual({
      title: "Harbor & Pine Logistics can't be deleted yet",
      description: "It has 3 deals. Move them to another organization or delete them first.",
    });
    expect(organizationDeleteCopy(ORG, { deal_count: 1, contact_count: 0 }).description).toBe(
      "It has 1 deal. Move it to another organization or delete it first.",
    );
    expect(organizationDeleteCopy(ORG, { deal_count: 1, contact_count: 0 }).confirmLabel).toBeUndefined();
  });

  it("says an organization's contacts are kept (DEL-3)", () => {
    expect(organizationDeleteCopy(ORG, { deal_count: 0, contact_count: 4 })).toEqual({
      title: "Delete Harbor & Pine Logistics?",
      description: "Its 4 contacts will be kept, with no organization. This can't be undone.",
      confirmLabel: "Delete organization",
    });
    expect(organizationDeleteCopy(ORG, { deal_count: 0, contact_count: 1 }).description).toBe(
      "Its 1 contact will be kept, with no organization. This can't be undone.",
    );
    expect(organizationDeleteCopy(ORG, { deal_count: 0, contact_count: 0 }).description).toBe("This can't be undone.");
  });

  it("counts a contact's activities and deals (DEL-4)", () => {
    expect(contactDeleteCopy("Ana Silva", { activity_count: 6, deal_count: 2 })).toEqual({
      title: "Delete Ana Silva?",
      description:
        "This also deletes the 6 activities logged on this contact. The 2 deals where they're the main contact are kept, with no main contact. This can't be undone.",
      confirmLabel: "Delete contact",
    });
    expect(contactDeleteCopy("Ana Silva", { activity_count: 1, deal_count: 1 }).description).toBe(
      "This also deletes the 1 activity logged on this contact. The 1 deal where they're the main contact is kept, with no main contact. This can't be undone.",
    );
    expect(contactDeleteCopy("Ana Silva", { activity_count: 0, deal_count: 2 }).description).toBe(
      "The 2 deals where they're the main contact are kept, with no main contact. This can't be undone.",
    );
    expect(contactDeleteCopy("Ana Silva", { activity_count: 3, deal_count: 0 }).description).toBe(
      "This also deletes the 3 activities logged on this contact. This can't be undone.",
    );
    expect(contactDeleteCopy("Ana Silva", { activity_count: 0, deal_count: 0 }).description).toBe("This can't be undone.");
  });

  it("counts a deal's activities (DEL-5)", () => {
    expect(dealDeleteCopy("Growth plan, 40 seats", { activity_count: 5 })).toEqual({
      title: "Delete Growth plan, 40 seats?",
      description: "This also deletes its 5 activities and its stage history. This can't be undone.",
      confirmLabel: "Delete deal",
    });
    expect(dealDeleteCopy("Growth plan, 40 seats", { activity_count: 1 }).description).toBe(
      "This also deletes its 1 activity and its stage history. This can't be undone.",
    );
    expect(dealDeleteCopy("Growth plan, 40 seats", { activity_count: 0 }).description).toBe(
      "This also deletes its stage history. This can't be undone.",
    );
  });

  it("names an activity by its type (DEL-6)", () => {
    expect(activityDeleteCopy("call")).toEqual({
      title: "Delete this call?",
      description: "This can't be undone.",
      confirmLabel: "Delete call",
    });
    expect(activityDeleteCopy("email").title).toBe("Delete this email?");
    expect(activityDeleteCopy("note").title).toBe("Delete this note?");
  });
});
