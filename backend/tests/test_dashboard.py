"""The dashboard, on a small known data set: DSH-2 to DSH-9."""

from datetime import date, timedelta

import pytest

from backend.tests.conftest import TODAY


@pytest.fixture
def known(client, make, fake_clock):
    """A small data set with known figures, today 2026-12-09."""
    org = make.org("Harbor & Pine Logistics")
    ana = make.contact(org, "Ana Silva")

    def deal(stage, value, close=None, **extra):
        body = {"stage": stage, "value": value, **extra}
        if close:
            body["close_date"] = close.isoformat()
        return make.deal(org, ana, **body)

    def walk(d, *stages, close=None):
        for stage in stages:
            fake_clock.advance()
            body = {"stage": stage}
            if close and stage in ("won", "lost"):
                body["close_date"] = close.isoformat()
            client.patch(f"/api/deals/{d['id']}", json=body)

    # Won this month, last month, in January, and 13 months ago (left out).
    walk(deal("new", 30_000), "qualified", "proposal", "negotiation", "won", close=date(2026, 12, 3))
    walk(deal("negotiation", 12_000), "won", close=date(2026, 12, 7))
    walk(deal("new", 50_000), "proposal", "won", close=date(2026, 11, 20))
    deal("won", 70_000, close=date(2026, 1, 5))
    deal("won", 99_000, close=date(2025, 11, 15))

    # Lost: at Proposal (with history), with no history, and outside the 12 months.
    walk(deal("new", 20_000), "qualified", "proposal", "lost", close=date(2026, 10, 2))
    deal("lost", 8_000, close=date(2026, 12, 1))
    walk(deal("new", 44_000), "negotiation", "lost", close=date(2025, 12, 20))

    # Open, including one that skipped stages and one created past New.
    deal("new", 10_000)
    walk(deal("new", 40_000), "negotiation")  # skipped Qualified and Proposal
    deal("proposal", 25_000, probability=60)  # created at Proposal, hand-set probability
    return {"org": org, "ana": ana}


def test_twelve_months_oldest_first_ending_this_month(client, known):
    months = client.get("/api/dashboard").json()["months"]
    assert [m["month"] for m in months] == [f"2026-{n:02d}" for n in range(1, 13)]
    by_month = {m["month"]: m for m in months}
    assert by_month["2026-12"] == {"month": "2026-12", "revenue_won": 42_000, "deals_won": 2, "deals_lost": 1}
    assert by_month["2026-11"] == {"month": "2026-11", "revenue_won": 50_000, "deals_won": 1, "deals_lost": 0}
    assert by_month["2026-10"]["deals_lost"] == 1
    assert by_month["2026-01"]["revenue_won"] == 70_000
    assert sum(m["revenue_won"] for m in months) == 162_000  # 13 months ago is left out


def test_this_month_and_the_target(client, known):
    reply = client.get("/api/dashboard").json()
    assert reply["today"] == TODAY.isoformat()
    assert reply["monthly_target"] == 60_000
    assert reply["months"][-1]["revenue_won"] == 42_000


def test_the_open_pipeline_and_its_expected_revenue_by_stage(client, known):
    pipeline = client.get("/api/dashboard").json()["open_pipeline"]
    assert (pipeline["deal_count"], pipeline["value"]) == (3, 75_000)
    assert pipeline["expected_value"] == 1_000 + 15_000 + 30_000
    assert pipeline["by_stage"] == [
        {"stage": "new", "deal_count": 1, "value": 10_000, "expected_value": 1_000},
        {"stage": "qualified", "deal_count": 0, "value": 0, "expected_value": 0},
        {"stage": "proposal", "deal_count": 1, "value": 25_000, "expected_value": 15_000},
        {"stage": "negotiation", "deal_count": 1, "value": 40_000, "expected_value": 30_000},
    ]


def test_the_funnel(client, known):
    funnel = client.get("/api/dashboard").json()["funnel"]
    steps = {s["stage"]: (s["deal_count"], s["value"]) for s in funnel["stages"]}
    # In play: won 30k, 12k, 50k, 70k; lost 20k (reached Proposal), 8k (no history, New);
    # open 10k (New), 40k (Negotiation, skipped two), 25k (created at Proposal).
    assert [s["stage"] for s in funnel["stages"]] == ["new", "qualified", "proposal", "negotiation", "won"]
    assert steps["new"] == (9, 265_000)
    assert steps["qualified"] == (7, 247_000)
    assert steps["proposal"] == (7, 247_000)
    assert steps["negotiation"] == (5, 202_000)
    assert steps["won"] == (4, 162_000)
    assert funnel["lost"] == {"deal_count": 2, "value": 28_000}


def test_recent_activity_mixes_both_kinds_and_leaves_out_the_future(client, make, fake_clock):
    org = make.org()
    ana = make.contact(org)
    deal = make.deal(org, ana, stage="new")
    for n in range(8):
        fake_clock.advance()
        make.activity(contact=ana, description=f"Call {n}")
    fake_clock.advance()
    client.patch(f"/api/deals/{deal['id']}", json={"stage": "qualified"})
    fake_clock.advance()
    future = make.activity(deal=deal, occurred_at=(fake_clock.now + timedelta(days=2)).isoformat())
    fake_clock.advance()
    latest = make.activity(deal=deal, description="Latest")

    recent = client.get("/api/dashboard").json()["recent_activity"]
    assert len(recent) == 10
    assert recent[0]["id"] == latest["id"] and recent[0]["deal"]["id"] == deal["id"]
    assert recent[1]["kind"] == "stage_change" and recent[1]["deal"]["name"] == deal["name"]
    assert future["id"] not in [e["id"] for e in recent if e["kind"] == "activity"]
    times = [e["occurred_at"] for e in recent]
    assert times == sorted(times, reverse=True)
    assert recent[0]["organization"]["name"] == org["name"]


def test_follow_ups_in_three_groups(client, make):
    ana = make.contact(make.org())

    def follow(days, **extra):
        return make.activity(contact=ana, follow_up_date=(TODAY + timedelta(days=days)).isoformat(), **extra)

    old_overdue = follow(-5)
    new_overdue = follow(-1)
    due_today = follow(0)
    soon = follow(2)
    later = follow(9)
    follow(-3, follow_up_done=True)
    make.activity(contact=ana)  # no follow-up

    groups = client.get("/api/dashboard").json()["follow_ups"]
    assert [a["id"] for a in groups["overdue"]] == [old_overdue["id"], new_overdue["id"]]
    assert [a["id"] for a in groups["today"]] == [due_today["id"]]
    assert [a["id"] for a in groups["upcoming"]] == [soon["id"], later["id"]]
    assert groups["today"][0]["contact"]["name"] == "Ana Silva"

    client.patch(f"/api/activities/{due_today['id']}", json={"follow_up_done": True})
    assert client.get("/api/dashboard").json()["follow_ups"]["today"] == []


def test_a_changed_target_and_a_deal_marked_won_show_in_the_next_reply(client, make):
    deal = make.deal(make.org(), stage="negotiation", value=33_000)
    before = client.get("/api/dashboard").json()
    assert before["months"][-1]["revenue_won"] == 0

    client.put("/api/settings", json={"monthly_target": 80_000})
    client.post(f"/api/deals/{deal['id']}/move", json={"stage": "won"})

    after = client.get("/api/dashboard").json()
    assert after["monthly_target"] == 80_000
    assert after["months"][-1] == {"month": "2026-12", "revenue_won": 33_000, "deals_won": 1, "deals_lost": 0}
    assert after["open_pipeline"]["deal_count"] == 0


def test_the_dashboard_on_the_sample_data(sample_client):
    reply = sample_client.get("/api/dashboard").json()
    assert reply["open_pipeline"]["deal_count"] == 21
    groups = reply["follow_ups"]
    assert (len(groups["overdue"]), len(groups["today"]), len(groups["upcoming"])) == (4, 3, 6)
    assert len(reply["recent_activity"]) == 10
    this_month = reply["months"][-1]["revenue_won"]
    assert 0.4 * 60_000 <= this_month <= 0.8 * 60_000
