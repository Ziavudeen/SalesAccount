"""Activities: logging, changing (including marking done) and deleting (ACT-1 to ACT-4)."""

from datetime import UTC, datetime

from sqlalchemy import Connection, delete, insert, select, update

from backend import clock
from backend.db import activities, contacts, deals
from backend.errors import NotFound
from backend.services.timeline import activity_entry, activity_select


def _utc(moment: datetime) -> datetime:
    """A time without a zone is taken as UTC."""
    return moment.replace(tzinfo=UTC) if moment.tzinfo is None else moment.astimezone(UTC)


def get_activity(conn: Connection, activity_id: int) -> dict:
    row = conn.execute(activity_select().where(activities.c.id == activity_id)).first()
    if row is None:
        raise NotFound("Activity")
    entry = activity_entry(row)
    entry.pop("_created_at")
    return entry


def _row(conn: Connection, activity_id: int):
    row = conn.execute(select(activities).where(activities.c.id == activity_id)).first()
    if row is None:
        raise NotFound("Activity")
    return row


def create_activity(conn: Connection, data: dict) -> dict:
    """ACT-1: logged on one contact or one deal, which must exist."""
    if data.get("contact_id") is not None:
        if conn.execute(select(contacts.c.id).where(contacts.c.id == data["contact_id"])).first() is None:
            raise NotFound("Contact")
    elif conn.execute(select(deals.c.id).where(deals.c.id == data["deal_id"])).first() is None:
        raise NotFound("Deal")
    now = clock.now()
    occurred_at = _utc(data["occurred_at"]) if data.get("occurred_at") else now
    activity_id = conn.execute(
        insert(activities).values(
            type=data["type"],
            contact_id=data.get("contact_id"),
            deal_id=data.get("deal_id"),
            description=data["description"],
            occurred_at=occurred_at,
            follow_up_date=data.get("follow_up_date"),
            follow_up_done=bool(data.get("follow_up_done")) and data.get("follow_up_date") is not None,
            created_at=now,
            updated_at=now,
        )
    ).inserted_primary_key[0]
    return get_activity(conn, activity_id)


def update_activity(conn: Connection, activity_id: int, changes: dict) -> dict:
    """ACT-2 and ACT-4: type, description, time, follow-up date and done can change.
    The contact or deal it's logged on can't (the request model refuses them)."""
    row = _row(conn, activity_id)
    if "occurred_at" in changes:
        changes["occurred_at"] = _utc(changes["occurred_at"])
    follow_up_date = changes.get("follow_up_date", row.follow_up_date)
    if follow_up_date is None:
        changes["follow_up_done"] = False  # done only means something with a follow-up date
    conn.execute(update(activities).where(activities.c.id == activity_id).values(**changes, updated_at=clock.now()))
    return get_activity(conn, activity_id)


def delete_activity(conn: Connection, activity_id: int) -> None:
    """DEL-6: only this activity."""
    _row(conn, activity_id)
    conn.execute(delete(activities).where(activities.c.id == activity_id))
