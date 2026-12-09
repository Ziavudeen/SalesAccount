"""Deals: adding, reading, changing with the stage rules, and deleting."""

from datetime import datetime

from sqlalchemy import ColumnElement, Connection, delete, func, insert, select, update

from backend import clock, rules
from backend.db import activities, contacts, deals, organizations, stage_changes
from backend.errors import NotFound, RuleBroken


def deal_select():
    """Deals with their organization's and main contact's names."""
    return select(
        deals,
        organizations.c.name.label("organization_name"),
        contacts.c.name.label("contact_name"),
    ).select_from(
        deals.join(organizations, deals.c.organization_id == organizations.c.id).outerjoin(
            contacts, deals.c.contact_id == contacts.c.id
        )
    )


def deal_dict(row) -> dict:
    (deal_id, name, organization_id, contact_id, stage, value, probability, close_date, position,
     created_at, updated_at, organization_name, contact_name) = row
    return {
        "id": deal_id,
        "name": name,
        "organization": {"id": organization_id, "name": organization_name},
        "contact": {"id": contact_id, "name": contact_name} if contact_id is not None else None,
        "stage": stage,
        "value": value,
        "probability": probability,
        "close_date": close_date,
        "position": position,
        "created_at": created_at,
        "updated_at": updated_at,
    }


def list_deals(conn: Connection, where: ColumnElement[bool] | None = None) -> list[dict]:
    query = deal_select().order_by(deals.c.id)
    if where is not None:
        query = query.where(where)
    return [deal_dict(row) for row in conn.execute(query)]


def get_deal(conn: Connection, deal_id: int) -> dict:
    row = conn.execute(deal_select().where(deals.c.id == deal_id)).first()
    if row is None:
        raise NotFound("Deal")
    return deal_dict(row)


def deal_row(conn: Connection, deal_id: int):
    row = conn.execute(select(deals).where(deals.c.id == deal_id)).first()
    if row is None:
        raise NotFound("Deal")
    return row


def top_position(conn: Connection, stage: str) -> float:
    """The position at the top of a stage's column."""
    lowest = conn.execute(select(func.min(deals.c.position)).where(deals.c.stage == stage)).scalar_one()
    return rules.position_between(None, lowest)


def record_stage_change(conn: Connection, deal_id: int, from_stage: str, to_stage: str, when: datetime) -> None:
    """STG-9: "Moved from Proposal to Negotiation", recorded by Accountable itself."""
    conn.execute(
        insert(stage_changes).values(deal_id=deal_id, from_stage=from_stage, to_stage=to_stage, changed_at=when)
    )


def check_links(conn: Connection, organization_id: int, contact_id: int | None) -> None:
    """LNK-2 and LNK-3: the organization exists, and the main contact is there."""
    org = conn.execute(
        select(organizations.c.id, organizations.c.name).where(organizations.c.id == organization_id)
    ).first()
    if org is None:
        raise NotFound("Organization")
    if contact_id is None:
        return
    contact = conn.execute(
        select(contacts.c.name, contacts.c.organization_id).where(contacts.c.id == contact_id)
    ).first()
    if contact is None:
        raise NotFound("Contact")
    if contact.organization_id != organization_id:
        raise RuleBroken(
            "contact_not_at_organization",
            f"{contact.name} isn't at {org.name}. Choose a main contact from {org.name}, or none.",
        )


def create_deal(conn: Connection, data: dict) -> dict:
    check_links(conn, data["organization_id"], data.get("contact_id"))
    stage = data["stage"]
    probability, close_date = rules.new_deal_fields(
        stage, clock.today(), data.get("probability"), data.get("close_date")
    )
    now = clock.now()
    deal_id = conn.execute(
        insert(deals).values(
            name=data["name"],
            organization_id=data["organization_id"],
            contact_id=data.get("contact_id"),
            stage=stage,
            value=data["value"],
            probability=probability,
            close_date=close_date,
            position=top_position(conn, stage),  # a new deal goes to the top of its column
            created_at=now,
            updated_at=now,
        )
    ).inserted_primary_key[0]
    return get_deal(conn, deal_id)


def update_deal(conn: Connection, deal_id: int, changes: dict) -> dict:
    """Change a deal. When its stage changes, the stage rules apply (spec 2.5,
    "Changing a deal"), it goes to the top of its new column, and a stage-change
    entry is recorded, all in the caller's one transaction."""
    row = deal_row(conn, deal_id)
    organization_id = changes.get("organization_id", row.organization_id)
    contact_id = changes["contact_id"] if "contact_id" in changes else row.contact_id
    if "organization_id" in changes or "contact_id" in changes:
        check_links(conn, organization_id, contact_id)

    new_stage = changes.get("stage", row.stage)
    probability, close_date = rules.apply_stage_change(
        old_stage=row.stage,
        old_probability=row.probability,
        old_close_date=row.close_date,
        new_stage=new_stage,
        today=clock.today(),
        probability=changes.get("probability"),
        close_date=changes.get("close_date"),
    )
    now = clock.now()
    values = {
        "name": changes.get("name", row.name),
        "organization_id": organization_id,
        "contact_id": contact_id,
        "stage": new_stage,
        "value": changes.get("value", row.value),
        "probability": probability,
        "close_date": close_date,
        "updated_at": now,
    }
    if new_stage != row.stage:
        values["position"] = top_position(conn, new_stage)
        record_stage_change(conn, deal_id, row.stage, new_stage, now)
    conn.execute(update(deals).where(deals.c.id == deal_id).values(**values))
    return get_deal(conn, deal_id)


def delete_impact(conn: Connection, deal_id: int) -> dict:
    deal_row(conn, deal_id)
    count = conn.execute(
        select(func.count()).select_from(activities).where(activities.c.deal_id == deal_id)
    ).scalar_one()
    return {"activity_count": count}


def delete_deal(conn: Connection, deal_id: int) -> None:
    """DEL-5: its activities and stage history go with it (the database cascades)."""
    deal_row(conn, deal_id)
    conn.execute(delete(deals).where(deals.c.id == deal_id))
