// Small records for frontend tests.

import type { Contact, ContactDetail, Deal, OrganizationListItem } from "@/api/types";

const STAMP = "2026-11-02T15:00:00Z";

export function organization(id: number, name: string, extra: Partial<OrganizationListItem> = {}): OrganizationListItem {
  return {
    id,
    name,
    website: null,
    industry: null,
    notes: null,
    contact_count: 0,
    open_deal_count: 0,
    open_pipeline_value: 0,
    created_at: STAMP,
    updated_at: STAMP,
    ...extra,
  };
}

export function contact(id: number, name: string, organization: { id: number; name: string } | null, extra: Partial<Contact> = {}): Contact {
  return {
    id,
    name,
    email: null,
    phone: null,
    job_title: null,
    organization,
    status: "lead",
    created_at: STAMP,
    updated_at: STAMP,
    ...extra,
  };
}

export function deal(id: number, name: string, organization: { id: number; name: string }, extra: Partial<Deal> = {}): Deal {
  return {
    id,
    name,
    organization,
    contact: null,
    stage: "proposal",
    value: 48_000,
    probability: 50,
    close_date: "2026-12-20",
    position: id,
    created_at: STAMP,
    updated_at: STAMP,
    ...extra,
  };
}

export function contactDetail(base: Contact, deals: Deal[]): ContactDetail {
  return { ...base, deals };
}
