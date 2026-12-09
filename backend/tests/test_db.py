"""The database enforces what it can by itself (spec 2.4)."""

from datetime import UTC, date, datetime

import pytest
from sqlalchemy import delete, insert, select
from sqlalchemy.exc import IntegrityError

from backend.db import activities, contacts, create_schema, deals, make_engine, organizations, stage_changes

NOW = datetime(2026, 12, 9, 12, 0, tzinfo=UTC)
STAMPS = {"created_at": NOW, "updated_at": NOW}


@pytest.fixture
def db(tmp_path):
    engine = make_engine(tmp_path / "db.db")
    create_schema(engine)
    yield engine
    engine.dispose()


def add_org(conn, name="Harbor & Pine Logistics") -> int:
    return conn.execute(insert(organizations).values(name=name, **STAMPS)).inserted_primary_key[0]


def add_contact(conn, org_id=None, **values) -> int:
    row = {"name": "Ana Silva", "status": "lead", "organization_id": org_id, **STAMPS, **values}
    return conn.execute(insert(contacts).values(**row)).inserted_primary_key[0]


def add_deal(conn, org_id, contact_id=None, **values) -> int:
    row = {
        "name": "Growth plan, 40 seats",
        "organization_id": org_id,
        "contact_id": contact_id,
        "stage": "proposal",
        "value": 48_000,
        "probability": 50,
        "close_date": date(2027, 1, 15),
        "position": 1.0,
        **STAMPS,
        **values,
    }
    return conn.execute(insert(deals).values(**row)).inserted_primary_key[0]


def add_activity(conn, contact_id=None, deal_id=None, **values) -> int:
    row = {
        "type": "call",
        "contact_id": contact_id,
        "deal_id": deal_id,
        "description": "Walked through pricing.",
        "occurred_at": NOW,
        "follow_up_done": False,
        **STAMPS,
        **values,
    }
    return conn.execute(insert(activities).values(**row)).inserted_primary_key[0]


def refused(engine, action):
    with pytest.raises(IntegrityError):
        with engine.begin() as conn:
            action(conn)


def test_foreign_keys_and_wal_are_on(db):
    with db.connect() as conn:
        assert conn.exec_driver_sql("PRAGMA foreign_keys").scalar() == 1
        assert conn.exec_driver_sql("PRAGMA journal_mode").scalar() == "wal"


def test_refuses_a_deal_with_no_organization(db):
    refused(db, lambda conn: add_deal(conn, None))


def test_refuses_a_deal_at_an_organization_that_doesnt_exist(db):
    refused(db, lambda conn: add_deal(conn, 999))


def test_refuses_deleting_an_organization_with_deals(db):
    with db.begin() as conn:
        org = add_org(conn)
        add_deal(conn, org)
    refused(db, lambda conn: conn.execute(delete(organizations).where(organizations.c.id == org)))
    with db.connect() as conn:
        assert conn.execute(select(organizations.c.id)).scalars().all() == [org]


def test_refuses_an_activity_on_both_or_neither(db):
    with db.begin() as conn:
        org = add_org(conn)
        contact = add_contact(conn, org)
        deal = add_deal(conn, org, contact)
    refused(db, lambda conn: add_activity(conn, contact_id=contact, deal_id=deal))
    refused(db, lambda conn: add_activity(conn))


@pytest.mark.parametrize(
    "what, action",
    [
        ("stage", lambda conn, org: add_deal(conn, org, stage="closing")),
        ("status", lambda conn, org: add_contact(conn, org, status="prospect")),
        ("type", lambda conn, org: add_activity(conn, contact_id=add_contact(conn, org), type="meeting")),
        ("negative value", lambda conn, org: add_deal(conn, org, value=-1)),
        ("value over 100,000,000", lambda conn, org: add_deal(conn, org, value=100_000_001)),
        ("probability over 100", lambda conn, org: add_deal(conn, org, probability=101)),
        ("negative probability", lambda conn, org: add_deal(conn, org, probability=-5)),
        ("stage change to an unknown stage", lambda conn, org: conn.execute(
            insert(stage_changes).values(deal_id=add_deal(conn, org), from_stage="new", to_stage="closing", changed_at=NOW))),
    ],
)
def test_refuses_unknown_values_and_out_of_range_numbers(db, what, action):
    with db.begin() as conn:
        org = add_org(conn)
    refused(db, lambda conn: action(conn, org))


def test_refuses_a_second_organization_whose_name_differs_only_in_capitals(db):
    with db.begin() as conn:
        add_org(conn, "Harbor & Pine Logistics")
    refused(db, lambda conn: add_org(conn, "HARBOR & pine logistics"))


def test_deleting_an_organization_keeps_its_contacts_with_no_organization(db):
    with db.begin() as conn:
        org = add_org(conn)
        contact = add_contact(conn, org)
        conn.execute(delete(organizations).where(organizations.c.id == org))
    with db.connect() as conn:
        assert conn.execute(select(contacts.c.organization_id).where(contacts.c.id == contact)).scalar_one() is None


def test_deleting_a_contact_removes_their_activities_and_keeps_their_deals(db):
    with db.begin() as conn:
        org = add_org(conn)
        contact = add_contact(conn, org)
        deal = add_deal(conn, org, contact)
        add_activity(conn, contact_id=contact)
        on_deal = add_activity(conn, deal_id=deal)
        conn.execute(delete(contacts).where(contacts.c.id == contact))
    with db.connect() as conn:
        assert conn.execute(select(activities.c.id)).scalars().all() == [on_deal]
        assert conn.execute(select(deals.c.contact_id).where(deals.c.id == deal)).scalar_one() is None


def test_deleting_a_deal_removes_its_activities_and_stage_history(db):
    with db.begin() as conn:
        org = add_org(conn)
        contact = add_contact(conn, org)
        deal = add_deal(conn, org, contact)
        add_activity(conn, deal_id=deal)
        on_contact = add_activity(conn, contact_id=contact)
        conn.execute(insert(stage_changes).values(deal_id=deal, from_stage="new", to_stage="proposal", changed_at=NOW))
        conn.execute(delete(deals).where(deals.c.id == deal))
    with db.connect() as conn:
        assert conn.execute(select(activities.c.id)).scalars().all() == [on_contact]
        assert conn.execute(select(stage_changes.c.id)).scalars().all() == []


def test_times_come_back_in_utc(db):
    with db.begin() as conn:
        org = add_org(conn)
    with db.connect() as conn:
        created = conn.execute(select(organizations.c.created_at).where(organizations.c.id == org)).scalar_one()
    assert created == NOW
    assert created.tzinfo is UTC
