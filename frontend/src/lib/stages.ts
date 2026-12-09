// The stages, statuses and activity types, with their names and colors.
// The same table lives in backend/rules.py; both are tested against STG-1 and STG-2.

export const STAGES = ["new", "qualified", "proposal", "negotiation", "won", "lost"] as const;
export type Stage = (typeof STAGES)[number];
export const OPEN_STAGES = ["new", "qualified", "proposal", "negotiation"] as const satisfies readonly Stage[];
export type OpenStage = (typeof OPEN_STAGES)[number];
export const CLOSED_STAGES = ["won", "lost"] as const satisfies readonly Stage[];

export const STAGE_NAMES: Record<Stage, string> = {
  new: "New",
  qualified: "Qualified",
  proposal: "Proposal",
  negotiation: "Negotiation",
  won: "Won",
  lost: "Lost",
};

export const USUAL_PROBABILITY: Record<Stage, number> = {
  new: 10,
  qualified: 25,
  proposal: 50,
  negotiation: 75,
  won: 100,
  lost: 0,
};

/** A new open deal is expected to close this many days from today, unless another date is entered. */
export const NEW_DEAL_CLOSE_DAYS = 30;

export function isOpen(stage: Stage): boolean {
  return (OPEN_STAGES as readonly Stage[]).includes(stage);
}

export function stageIndex(stage: Stage): number {
  return STAGES.indexOf(stage);
}

/**
 * Spec 2.9. `mark` is the dot, bar or column mark; `chart` the fill in charts;
 * `badge` the classes for a badge or chip; `tint` the light background;
 * `strong` the text color on the tint.
 */
export const STAGE_COLORS: Record<Stage, { mark: string; chart: string; tint: string; strong: string; badge: string }> = {
  new: { mark: "#06D6A0", chart: "#06D6A0", tint: "#D9F8EF", strong: "#037A5C", badge: "bg-sea-green-tint text-sea-green-strong" },
  qualified: { mark: "#FFC145", chart: "#FFC145", tint: "#FFF5DF", strong: "#8A5A00", badge: "bg-marigold-tint text-marigold-strong" },
  proposal: { mark: "#F78C6B", chart: "#EE7752", tint: "#FEEDE8", strong: "#B4471F", badge: "bg-coral-tint text-coral-strong" },
  negotiation: { mark: "#118AB2", chart: "#118AB2", tint: "#DBEEF4", strong: "#0B6E8F", badge: "bg-cerulean-tint text-cerulean-strong" },
  won: { mark: "#073B4C", chart: "#073B4C", tint: "#E1E9EC", strong: "#073B4C", badge: "bg-ink text-white" },
  lost: { mark: "#CDD8DB", chart: "#A9BCC2", tint: "#E9EEF0", strong: "#4A6B77", badge: "bg-sea-mist text-ink" },
};

export const STATUSES = ["lead", "qualified", "customer"] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_NAMES: Record<Status, string> = { lead: "Lead", qualified: "Qualified", customer: "Customer" };
/** The filter chips' plural names (TBL-6). */
export const STATUS_PLURALS: Record<Status, string> = { lead: "Leads", qualified: "Qualified", customer: "Customers" };

/** Sea Green, Marigold, Coral: the brand's order for three things side by side. */
export const STATUS_COLORS: Record<Status, { mark: string; badge: string }> = {
  lead: { mark: "#06D6A0", badge: "bg-sea-green-tint text-sea-green-strong" },
  qualified: { mark: "#FFC145", badge: "bg-marigold-tint text-marigold-strong" },
  customer: { mark: "#F78C6B", badge: "bg-coral-tint text-coral-strong" },
};

export const ACTIVITY_TYPES = ["note", "call", "email"] as const;
export type ActivityType = (typeof ACTIVITY_TYPES)[number];
export const ACTIVITY_NAMES: Record<ActivityType, string> = { note: "Note", call: "Call", email: "Email" };
export const ACTIVITY_COLORS: Record<ActivityType | "stage", string> = {
  call: "bg-sea-green-tint text-sea-green-strong",
  email: "bg-cerulean-tint text-cerulean-strong",
  note: "bg-marigold-tint text-marigold-strong",
  stage: "bg-page text-ink",
};
