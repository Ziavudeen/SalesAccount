// The wording of every delete dialog (spec 2.8). Counts of zero leave their sentence out.

import type { ActivityType } from "./stages";

const UNDONE = "This can't be undone.";

export type DeleteCopy = {
  title: string;
  description: string;
  /** The confirm button. Absent when the record can't be deleted yet. */
  confirmLabel?: string;
};

function sentences(...parts: (string | false)[]): string {
  return parts.filter(Boolean).join(" ");
}

/** DEL-2, DEL-3. */
export function organizationDeleteCopy(name: string, impact: { deal_count: number; contact_count: number }): DeleteCopy {
  const deals = impact.deal_count;
  if (deals > 0) {
    const one = deals === 1;
    return {
      title: `${name} can't be deleted yet`,
      description: one
        ? "It has 1 deal. Move it to another organization or delete it first."
        : `It has ${deals} deals. Move them to another organization or delete them first.`,
    };
  }
  const contacts = impact.contact_count;
  return {
    title: `Delete ${name}?`,
    description: sentences(
      contacts === 1 && "Its 1 contact will be kept, with no organization.",
      contacts > 1 && `Its ${contacts} contacts will be kept, with no organization.`,
      UNDONE,
    ),
    confirmLabel: "Delete organization",
  };
}

/** DEL-4. */
export function contactDeleteCopy(name: string, impact: { activity_count: number; deal_count: number }): DeleteCopy {
  const activities = impact.activity_count;
  const deals = impact.deal_count;
  return {
    title: `Delete ${name}?`,
    description: sentences(
      activities === 1 && "This also deletes the 1 activity logged on this contact.",
      activities > 1 && `This also deletes the ${activities} activities logged on this contact.`,
      deals === 1 && "The 1 deal where they're the main contact is kept, with no main contact.",
      deals > 1 && `The ${deals} deals where they're the main contact are kept, with no main contact.`,
      UNDONE,
    ),
    confirmLabel: "Delete contact",
  };
}

/** DEL-5. Every deal may have a stage history, which has no count of its own. */
export function dealDeleteCopy(name: string, impact: { activity_count: number }): DeleteCopy {
  const activities = impact.activity_count;
  return {
    title: `Delete ${name}?`,
    description: sentences(
      activities === 0 && "This also deletes its stage history.",
      activities === 1 && "This also deletes its 1 activity and its stage history.",
      activities > 1 && `This also deletes its ${activities} activities and its stage history.`,
      UNDONE,
    ),
    confirmLabel: "Delete deal",
  };
}

/** DEL-6. */
export function activityDeleteCopy(type: ActivityType): DeleteCopy {
  return { title: `Delete this ${type}?`, description: UNDONE, confirmLabel: `Delete ${type}` };
}
