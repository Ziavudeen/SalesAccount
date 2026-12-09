"""Contacts: adding, reading, changing (with LNK-4) and deleting."""

from sqlalchemy import ColumnElement, Connection, and_, delete, func, insert, select, update

from backend import clock
from backend.db import activities, contacts, deals, organizations
from backend.errors import NotFound
from backend.services.deals import list_deals


def contact_select():
    """Contacts with their organization's name."""
    return select(contacts, organizations.c.name.label("organization_name")).select_from(
        contacts.outerjoin(organizations, contacts.c.organization_id == organizations.c.id)
    )


def contact_dict(row) -> dict:
    (contact_id, name, email, phone, job_title, organization_id, status, created_at, updated_at,
     organization_name) = row
    return {
        "id": contact_id,
        "name": name,
        "email": email,
        "phone": phone,
        "job_title": job_title,
        "organization": {"id": organization_id, "name": organization_name} if organization_id is not None else None,
        "status": status,
        "created_at": created_at,
        "updated_at": updated_at,
    }


def list_contacts(conn: Connection, where: ColumnElement[bool] | None = None) -> list[dict]:
    query = contact_select().order_by(contacts.c.id)
    if where is not None:
        query = query.where(where)
    return [contact_dict(row) for row in conn.execute(query)]


def contact_row(conn: Connection, contact_id: int):
    row = conn.execute(select(contacts).where(contacts.c.id == contact_id)).first()
    if row is None:
        raise NotFound("Contact")
    return row


def get_contact(conn: Connection, contact_id: int) -> dict:
    """LNK-5: the contact, their organization and the deals where they're the main contact."""
    row = conn.execute(contact_select().where(contacts.c.id == contact_id)).first()
    if row is None:
        raise NotFound("Contact")
    return {**contact_dict(row), "deals": list_deals(conn, deals.c.contact_id == contact_id)}


def _check_organization(conn: Connection, organization_id: int | None) -> None:
    if organization_id is None:
        return
    if conn.execute(select(organizations.c.id).where(organizations.c.id == organization_id)).first() is None:
        raise NotFound("Organization")


def create_contact(conn: Connection, data: dict) -> dict:
    _check_organization(conn, data.get("organization_id"))
    now = clock.now()
    contact_id = conn.execute(
        insert(contacts).values(**data, created_at=now, updated_at=now)
    ).inserted_primary_key[0]
    return get_contact(conn, contact_id)


def update_contact(conn: Connection, contact_id: int, changes: dict) -> dict:
    """Change a contact. A change of organization removes them as main contact on
    the old organization's deals (LNK-4), and the reply says how many."""
    row = contact_row(conn, contact_id)
    removed = 0
    if "organization_id" in changes and changes["organization_id"] != row.organization_id:
        _check_organization(conn, changes["organization_id"])
        if row.organization_id is not None:
            removed = conn.execute(
                update(deals)
                .where(and_(deals.c.contact_id == contact_id, deals.c.organization_id == row.organization_id))
                .values(contact_id=None, updated_at=clock.now())
            ).rowcount
    conn.execute(update(contacts).where(contacts.c.id == contact_id).values(**changes, updated_at=clock.now()))
    return {**get_contact(conn, contact_id), "removed_as_main_contact": removed}


def delete_impact(conn: Connection, contact_id: int) -> dict:
    contact_row(conn, contact_id)
    activity_count = conn.execute(
        select(func.count()).select_from(activities).where(activities.c.contact_id == contact_id)
    ).scalar_one()
    deal_count = conn.execute(
        select(func.count()).select_from(deals).where(deals.c.contact_id == contact_id)
    ).scalar_one()
    return {"activity_count": activity_count, "deal_count": deal_count}


def delete_contact(conn: Connection, contact_id: int) -> None:
    """DEL-4: their activities go; their deals stay with no main contact (the database does both)."""
    contact_row(conn, contact_id)
    conn.execute(delete(contacts).where(contacts.c.id == contact_id))
