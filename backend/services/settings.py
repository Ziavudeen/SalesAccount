"""The monthly sales target (TGT-1)."""

from sqlalchemy import Connection, insert, select, update

from backend.db import settings

DEFAULT_MONTHLY_TARGET = 60_000


def get_target(conn: Connection) -> int:
    target = conn.execute(select(settings.c.monthly_target).where(settings.c.id == 1)).scalar_one_or_none()
    if target is None:
        ensure_row(conn)
        return DEFAULT_MONTHLY_TARGET
    return target


def set_target(conn: Connection, amount: int) -> int:
    ensure_row(conn)
    conn.execute(update(settings).where(settings.c.id == 1).values(monthly_target=amount))
    return amount


def has_row(conn: Connection) -> bool:
    return conn.execute(select(settings.c.id).where(settings.c.id == 1)).first() is not None


def ensure_row(conn: Connection, amount: int = DEFAULT_MONTHLY_TARGET) -> None:
    if not has_row(conn):
        conn.execute(insert(settings).values(id=1, monthly_target=amount))
