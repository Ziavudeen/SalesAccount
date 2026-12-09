"""Timelines (ACT-5 to ACT-7): two queries, one for activities and one for stage
changes, merged and sorted in Python, newest first."""

from sqlalchemy import Connection, Select, func, or_, select

from backend.db import activities, contacts, deals, organizations, stage_changes
from backend.services.contacts import contact_row
from backend.services.deals import deal_row

_activity_org = organizations.alias("activity_org")
_contact_org = organizations.alias("contact_org")
_deal_org = organizations.alias("deal_org")


def activity_select() -> Select:
    """Activities with their contact or deal, and that record's organization."""
    return select(
        activities,
        contacts.c.name.label("contact_name"),
        deals.c.name.label("deal_name"),
        func.coalesce(_deal_org.c.id, _contact_org.c.id).label("organization_id"),
        func.coalesce(_deal_org.c.name, _contact_org.c.name).label("organization_name"),
    ).select_from(
        activities.outerjoin(contacts, activities.c.contact_id == contacts.c.id)
        .outerjoin(_contact_org, contacts.c.organization_id == _contact_org.c.id)
        .outerjoin(deals, activities.c.deal_id == deals.c.id)
        .outerjoin(_deal_org, deals.c.organization_id == _deal_org.c.id)
    )


def stage_change_select() -> Select:
    """Stage changes with their deal and its organization."""
    return select(
        stage_changes,
        deals.c.name.label("deal_name"),
        _activity_org.c.id.label("organization_id"),
        _activity_org.c.name.label("organization_name"),
    ).select_from(
        stage_changes.join(deals, stage_changes.c.deal_id == deals.c.id).join(
            _activity_org, deals.c.organization_id == _activity_org.c.id
        )
    )


def _ref(record_id, name) -> dict | None:
    return {"id": record_id, "name": name} if record_id is not None else None


def activity_entry(row) -> dict:
    return {
        "kind": "activity",
        "id": row.id,
        "type": row.type,
        "description": row.description,
        "occurred_at": row.occurred_at,
        "follow_up_date": row.follow_up_date,
        "follow_up_done": row.follow_up_done,
        "contact": _ref(row.contact_id, row.contact_name),
        "deal": _ref(row.deal_id, row.deal_name),
        "organization": _ref(row.organization_id, row.organization_name),
        "_created_at": row.created_at,
    }


def stage_change_entry(row) -> dict:
    return {
        "kind": "stage_change",
        "id": row.id,
        "from_stage": row.from_stage,
        "to_stage": row.to_stage,
        "occurred_at": row.changed_at,
        "deal": {"id": row.deal_id, "name": row.deal_name},
        "organization": _ref(row.organization_id, row.organization_name),
        "_created_at": row.changed_at,
    }


def newest_first(entries: list[dict]) -> list[dict]:
    """ACT-7: by when it happened, then the most recently created first."""
    entries.sort(
        key=lambda e: (e["occurred_at"], e["_created_at"], e["kind"] == "activity", e["id"]),
        reverse=True,
    )
    for entry in entries:
        entry.pop("_created_at", None)
    return entries


def deal_timeline(conn: Connection, deal_id: int) -> list[dict]:
    """ACT-5: the deal's activities and its stage changes."""
    deal_row(conn, deal_id)
    entries = [activity_entry(r) for r in conn.execute(activity_select().where(activities.c.deal_id == deal_id))]
    entries += [
        stage_change_entry(r) for r in conn.execute(stage_change_select().where(stage_changes.c.deal_id == deal_id))
    ]
    return newest_first(entries)


def contact_timeline(conn: Connection, contact_id: int) -> list[dict]:
    """ACT-6: the contact's own activities, plus the activities and stage changes of
    the deals where they're the main contact now (Concern 5)."""
    contact_row(conn, contact_id)
    their_deals = select(deals.c.id).where(deals.c.contact_id == contact_id)
    entries = [
        activity_entry(r)
        for r in conn.execute(
            activity_select().where(or_(activities.c.contact_id == contact_id, activities.c.deal_id.in_(their_deals)))
        )
    ]
    entries += [
        stage_change_entry(r)
        for r in conn.execute(stage_change_select().where(stage_changes.c.deal_id.in_(their_deals)))
    ]
    return newest_first(entries)
