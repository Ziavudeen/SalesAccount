// The API's replies (backend/schemas.py). Days are "YYYY-MM-DD"; times are ISO strings in UTC.

import type { Day } from "@/lib/dates";
import type { ActivityType, Stage, Status } from "@/lib/stages";

export type Ref = { id: number; name: string };

export type Settings = { monthly_target: number };

export type Organization = {
  id: number;
  name: string;
  website: string | null;
  industry: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type OrganizationListItem = Organization & {
  contact_count: number;
  open_deal_count: number;
  open_pipeline_value: number;
};

export type OrganizationDetail = Organization & { contacts: Contact[]; deals: Deal[] };
export type OrganizationDeleteImpact = { can_delete: boolean; deal_count: number; contact_count: number };
export type OrganizationInput = { name: string; website?: string | null; industry?: string | null; notes?: string | null };

export type Contact = {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  job_title: string | null;
  organization: Ref | null;
  status: Status;
  created_at: string;
  updated_at: string;
};

export type ContactDetail = Contact & { deals: Deal[] };
export type ContactSaved = ContactDetail & { removed_as_main_contact: number };
export type ContactDeleteImpact = { activity_count: number; deal_count: number };
export type ContactInput = {
  name: string;
  email?: string | null;
  phone?: string | null;
  job_title?: string | null;
  organization_id?: number | null;
  status?: Status;
};

export type Deal = {
  id: number;
  name: string;
  organization: Ref;
  contact: Ref | null;
  stage: Stage;
  value: number;
  probability: number;
  close_date: Day;
  position: number;
  created_at: string;
  updated_at: string;
};

export type DealDeleteImpact = { activity_count: number };
export type DealInput = {
  name: string;
  organization_id: number;
  contact_id?: number | null;
  stage?: Stage;
  value: number;
  probability?: number | null;
  close_date?: Day | null;
};
export type DealMove = { stage: Stage; above_id: number | null; below_id: number | null };

export type ActivityEntry = {
  kind: "activity";
  id: number;
  type: ActivityType;
  description: string;
  occurred_at: string;
  follow_up_date: Day | null;
  follow_up_done: boolean;
  contact: Ref | null;
  deal: Ref | null;
  organization: Ref | null;
};

export type StageChangeEntry = {
  kind: "stage_change";
  id: number;
  from_stage: Stage;
  to_stage: Stage;
  occurred_at: string;
  deal: Ref;
  organization: Ref | null;
};

export type TimelineEntry = ActivityEntry | StageChangeEntry;

export type ActivityInput = {
  type: ActivityType;
  contact_id?: number | null;
  deal_id?: number | null;
  description: string;
  occurred_at?: string | null;
  follow_up_date?: Day | null;
  follow_up_done?: boolean;
};
/** Only the follow-up date can be cleared; the API refuses a blank type, description, time or done. */
export type ActivityPatch = {
  type?: ActivityType;
  description?: string;
  occurred_at?: string;
  follow_up_date?: Day | null;
  follow_up_done?: boolean;
};

export type BoardColumn = { stage: Stage; deals: Deal[] };
export type Board = { columns: BoardColumn[] };

export type MonthFigures = { month: string; revenue_won: number; deals_won: number; deals_lost: number };
export type StageFigures = { stage: Stage; deal_count: number; value: number; expected_value: number };
export type OpenPipeline = { deal_count: number; value: number; expected_value: number; by_stage: StageFigures[] };
export type FunnelStep = { stage: Stage; deal_count: number; value: number };
export type Funnel = { stages: FunnelStep[]; lost: { deal_count: number; value: number } };
export type FollowUps = { overdue: ActivityEntry[]; today: ActivityEntry[]; upcoming: ActivityEntry[] };

export type Dashboard = {
  today: Day;
  monthly_target: number;
  months: MonthFigures[];
  open_pipeline: OpenPipeline;
  funnel: Funnel;
  recent_activity: TimelineEntry[];
  follow_ups: FollowUps;
};
