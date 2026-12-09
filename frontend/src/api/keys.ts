// Query keys. Each area's keys share a first part, so invalidating
// ["deals"] refreshes the list, every deal and every deal's timeline.

export const keys = {
  settings: ["settings"] as const,
  organizations: ["organizations"] as const,
  organizationList: ["organizations", "list"] as const,
  organization: (id: number) => ["organizations", "detail", id] as const,
  contacts: ["contacts"] as const,
  contactList: ["contacts", "list"] as const,
  contact: (id: number) => ["contacts", "detail", id] as const,
  contactTimeline: (id: number) => ["contacts", "timeline", id] as const,
  deals: ["deals"] as const,
  dealList: ["deals", "list"] as const,
  deal: (id: number) => ["deals", "detail", id] as const,
  dealTimeline: (id: number) => ["deals", "timeline", id] as const,
  pipeline: ["pipeline"] as const,
  dashboard: ["dashboard"] as const,
};
