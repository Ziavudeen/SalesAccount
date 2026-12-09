"""SMP-1 to SMP-5: the sample data and the large set."""

import os
import sqlite3
import subprocess
import sys
from collections import Counter
from datetime import date, timedelta
from pathlib import Path

import pytest
from sqlalchemy import func, select

from backend import rules, seed
from backend.db import activities, contacts, deals, make_engine, organizations, settings, stage_changes
from backend.tests.conftest import TODAY

ROOT = Path(__file__).resolve().parents[2]


def rows(engine, table):
    with engine.connect() as conn:
        return [dict(r._mapping) for r in conn.execute(select(table).order_by(table.c.id))]


@pytest.fixture
def engine(tmp_path):
    engine = make_engine(tmp_path / "seed.db")
    yield engine
    engine.dispose()


def test_the_sample_data_matches_smp_3(engine):
    counts = seed.reset(engine, "sample", TODAY)
    assert counts["organizations"] == 20
    assert counts["contacts"] == 60
    assert counts["deals"] == 45
    assert counts["activities"] == 150

    loaded = seed.Dataset(
        organizations=rows(engine, organizations),
        contacts=rows(engine, contacts),
        deals=rows(engine, deals),
        stage_changes=rows(engine, stage_changes),
        activities=rows(engine, activities),
        monthly_target=rows(engine, settings)[0]["monthly_target"],
    )
    # The same checks the loader makes, run again on what's in the database.
    assert seed.check_sample(loaded, TODAY) == []


def test_the_sample_data_has_the_shape_of_smp_3(engine):
    seed.reset(engine, "sample", TODAY)
    all_deals = rows(engine, deals)
    last_30 = TODAY - timedelta(days=30)
    won = [d for d in all_deals if d["stage"] == "won"]
    lost = [d for d in all_deals if d["stage"] == "lost"]
    assert len(won) == 16 and sum(d["close_date"] >= last_30 for d in won) == 3
    assert len(lost) == 8 and sum(d["close_date"] >= last_30 for d in lost) == 2
    assert Counter(d["stage"] for d in all_deals if rules.is_open(d["stage"])) == Counter(
        new=5, qualified=6, proposal=5, negotiation=5
    )
    assert sum(rules.is_late(d["stage"], d["close_date"], TODAY) for d in all_deals) == 4

    this_month = sum(d["value"] for d in won if d["close_date"] >= TODAY.replace(day=1))
    assert 24_000 <= this_month <= 48_000

    # Every deal that has moved has a history consistent with its stage, and
    # the lost deals got to different stages.
    history = {}
    for change in sorted(rows(engine, stage_changes), key=lambda c: c["changed_at"]):
        history.setdefault(change["deal_id"], []).append((change["from_stage"], change["to_stage"]))
    for deal in all_deals:
        moves = history.get(deal["id"], [])
        if deal["stage"] != "new":
            assert moves, deal
        if moves:
            assert moves[-1][1] == deal["stage"]
            assert all(a[1] == b[0] for a, b in zip(moves, moves[1:]))
    assert len({rules.funnel_reach("lost", history[d["id"]]) for d in lost}) >= 3

    # Only made-up .example addresses.
    assert all(o["website"].endswith(".example") for o in rows(engine, organizations))
    assert all(c["email"].endswith(".example") for c in rows(engine, contacts) if c["email"])

    # Positions number each column 1, 2, 3...
    by_stage = {}
    for deal in all_deals:
        by_stage.setdefault(deal["stage"], []).append(deal["position"])
    for positions in by_stage.values():
        assert sorted(positions) == [float(n) for n in range(1, len(positions) + 1)]


@pytest.mark.parametrize(
    "today",
    [
        date(2026, 12, 9),  # mid-month
        date(2026, 12, 15),
        date(2026, 12, 1),  # the 1st
        date(2027, 3, 1),  # the 1st, after a short month
        date(2027, 3, 3),
        date(2026, 12, 31),  # the last day of a month
        date(2027, 2, 28),
        date(2026, 4, 30),
        date(2027, 1, 1),  # January 1
        date(2028, 2, 29),  # February 29
        date(2028, 3, 31),
    ],
)
def test_the_sample_data_holds_on_any_day(today):
    assert seed.check_sample(seed.build_sample(today), today) == []


def test_two_loads_on_the_same_day_are_identical(tmp_path):
    first = make_engine(tmp_path / "one.db")
    second = make_engine(tmp_path / "two.db")
    seed.reset(first, "sample", TODAY)
    seed.reset(second, "sample", TODAY)
    for table in (organizations, contacts, deals, stage_changes, activities, settings):
        assert rows(first, table) == rows(second, table)
    first.dispose()
    second.dispose()


def test_the_large_set_has_its_counts(engine):
    counts = seed.reset(engine, "large", TODAY)
    assert {k: counts[k] for k in ("organizations", "contacts", "deals", "activities")} == {
        "organizations": 300,
        "contacts": 1500,
        "deals": 2000,
        "activities": 6000,
    }


def test_the_seed_command_replaces_existing_data_while_another_connection_is_open(tmp_path):
    path = tmp_path / "running.db"
    engine = make_engine(path)
    seed.reset(engine, "large", TODAY)

    # Another connection, as a running app would hold, with a read done on it.
    other = sqlite3.connect(path, timeout=10)
    assert other.execute("SELECT count(*) FROM deals").fetchone()[0] == 2000

    env = {**os.environ, "ACCOUNTABLE_DB_PATH": str(path)}
    result = subprocess.run(
        [sys.executable, "-m", "backend.seed"],
        cwd=ROOT,
        env=env,
        capture_output=True,
        text=True,
        timeout=120,
    )
    assert result.returncode == 0, result.stderr
    assert "Loaded the sample data" in result.stdout

    assert other.execute("SELECT count(*) FROM deals").fetchone()[0] == 45
    other.close()
    with engine.connect() as conn:
        assert conn.execute(select(func.count()).select_from(organizations)).scalar_one() == 20
    engine.dispose()


def test_a_broken_data_set_loads_nothing(engine, monkeypatch):
    seed.reset(engine, "sample", TODAY)
    monkeypatch.setattr(seed, "check_sample", lambda ds, today: ["something is wrong"])
    with pytest.raises(seed.SeedError):
        seed.reset(engine, "sample", TODAY)
    assert len(rows(engine, deals)) == 45
