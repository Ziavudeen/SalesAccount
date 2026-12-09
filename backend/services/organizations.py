"""Organizations: adding, reading, changing and deleting."""

from sqlalchemy import Connection, delete, func, insert, select, update

from backend import clock, rules
from backend.db import contacts, deals, organizations
from backend.errors import NotFound, RuleBroken
from backend.services.contacts import list_contacts
from backend.services.deals import list_deals


def _plural(count: int, word: str) -> str:
    return f"{count} {word}" if count == 1 else f"{count} {word}s"


def list_organizations(conn: Connection) -> list[dict]:
    """Every organization, with its number of contacts, number of open deals and
    open pipeline value, in one query."""
    contact_counts = (
        select(contacts.c.organization_id, func.count().label("contact_count"))
        .where(contacts.c.organization_id.is_not(None))
        .group_by(contacts.c.organization_id)
        .subquery()
    )
    open_deals = (
        select(
            deals.c.organization_id,
            func.count().label("open_deal_count"),
            func.sum(deals.c.value).label("open_pipeline_value"),
        )
        .where(deals.c.stage.in_(rules.OPEN_STAGES))
        .group_by(deals.c.organization_id)
        .subquery()
    )
    query = (
        select(
            organizations,
            func.coalesce(contact_counts.c.contact_count, 0).label("contact_count"),
            func.coalesce(open_deals.c.open_deal_count, 0).label("open_deal_count"),
            func.coalesce(open_deals.c.open_pipeline_value, 0).label("open_pipeline_value"),
        )
        .select_from(
            organizations.outerjoin(contact_counts, contact_counts.c.organization_id == organizations.c.id).outerjoin(
                open_deals, open_deals.c.organization_id == organizations.c.id
            )
        )
        .order_by(organizations.c.id)
    )
    return [dict(row._mapping) for row in conn.execute(query)]


def organization_row(conn: Connection, organization_id: int):
    row = conn.execute(select(organizations).where(organizations.c.id == organization_id)).first()
    if row is None:
        raise NotFound("Organization")
    return row


def get_organization(conn: Connection, organization_id: int) -> dict:
    """LNK-5: the organization with its contacts and its deals."""
    row = organization_row(conn, organization_id)
    return {
        **dict(row._mapping),
        "contacts": list_contacts(conn, contacts.c.organization_id == organization_id),
        "deals": list_deals(conn, deals.c.organization_id == organization_id),
    }


def _check_name_free(conn: Connection, name: str, except_id: int | None = None) -> None:
    """Two organizations can't have the same name, ignoring capitals."""
    query = select(organizations.c.name).where(func.lower(organizations.c.name) == name.lower())
    if except_id is not None:
        query = query.where(organizations.c.id != except_id)
    taken = conn.execute(query).first()
    if taken is not None:
        raise RuleBroken("organization_name_taken", f"There's already an organization called {taken.name}.")


def create_organization(conn: Connection, data: dict) -> dict:
    _check_name_free(conn, data["name"])
    now = clock.now()
    organization_id = conn.execute(
        insert(organizations).values(**data, created_at=now, updated_at=now)
    ).inserted_primary_key[0]
    return get_organization(conn, organization_id)


def update_organization(conn: Connection, organization_id: int, changes: dict) -> dict:
    organization_row(conn, organization_id)
    if "name" in changes:
        _check_name_free(conn, changes["name"], except_id=organization_id)
    conn.execute(
        update(organizations).where(organizations.c.id == organization_id).values(**changes, updated_at=clock.now())
    )
    return get_organization(conn, organization_id)


def _counts(conn: Connection, organization_id: int) -> tuple[int, int]:
    deal_count = conn.execute(
        select(func.count()).select_from(deals).where(deals.c.organization_id == organization_id)
    ).scalar_one()
    contact_count = conn.execute(
        select(func.count()).select_from(contacts).where(contacts.c.organization_id == organization_id)
    ).scalar_one()
    return deal_count, contact_count


def delete_impact(conn: Connection, organization_id: int) -> dict:
    organization_row(conn, organization_id)
    deal_count, contact_count = _counts(conn, organization_id)
    return {"can_delete": deal_count == 0, "deal_count": deal_count, "contact_count": contact_count}


def delete_organization(conn: Connection, organization_id: int) -> None:
    """DEL-2 and DEL-3: refused while it has deals; its contacts are kept, with
    no organization (the database sets theirs to null)."""
    row = organization_row(conn, organization_id)
    deal_count, _ = _counts(conn, organization_id)
    if deal_count:
        them = "it" if deal_count == 1 else "them"
        raise RuleBroken(
            "organization_has_deals",
            f"{row.name} has {_plural(deal_count, 'deal')}. Move {them} to another organization or delete {them} first.",
        )
    conn.execute(delete(organizations).where(organizations.c.id == organization_id))
