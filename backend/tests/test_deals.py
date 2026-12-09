"""Deals: spec 1.1, LNK-2, LNK-3, STG-3 to STG-9, DEL-5."""

from datetime import date, timedelta

import pytest

from backend.tests.conftest import TODAY

LATER = (TODAY + timedelta(days=40)).isoformat()
EARLIER = (TODAY - timedelta(days=20)).isoformat()


def stage_changes(client, deal):
    entries = client.get(f"/api/deals/{deal['id']}/timeline").json()
    return [(e["from_stage"], e["to_stage"]) for e in entries if e["kind"] == "stage_change"]


def patch(client, deal, **changes):
    reply = client.patch(f"/api/deals/{deal['id']}", json=changes)
    assert reply.status_code == 200, reply.text
    return reply.json()


# Links ------------------------------------------------------------------------------------


def test_organization_is_required(client, make):
    body = {"name": "Growth plan", "value": 1000}
    assert client.post("/api/deals", json=body).status_code == 422
    assert client.post("/api/deals", json={**body, "organization_id": None}).status_code == 422
    assert client.post("/api/deals", json={**body, "organization_id": 999}).status_code == 404
    deal = make.deal(make.org())
    assert client.patch(f"/api/deals/{deal['id']}", json={"organization_id": None}).status_code == 422


def test_a_main_contact_from_another_organization_is_refused(client, make):
    harbor = make.org("Harbor & Pine Logistics")
    cobalt = make.org("Cobalt Freight")
    ana = make.contact(cobalt, "Ana Silva")
    reply = client.post("/api/deals", json={"name": "Deal", "value": 1000, "organization_id": harbor["id"], "contact_id": ana["id"]})
    assert reply.status_code == 409
    assert reply.json()["code"] == "contact_not_at_organization"
    assert reply.json()["detail"] == (
        "Ana Silva isn't at Harbor & Pine Logistics. Choose a main contact from Harbor & Pine Logistics, or none."
    )
    nobody = make.contact(None, "Leo Grant")
    assert client.post("/api/deals", json={"name": "D", "value": 1, "organization_id": harbor["id"], "contact_id": nobody["id"]}).status_code == 409


def test_changing_the_organization_but_not_the_contact_is_refused(client, make):
    harbor = make.org("Harbor & Pine Logistics")
    cobalt = make.org("Cobalt Freight")
    ana = make.contact(harbor)
    deal = make.deal(harbor, ana)
    reply = client.patch(f"/api/deals/{deal['id']}", json={"organization_id": cobalt["id"]})
    assert reply.status_code == 409
    assert client.get(f"/api/deals/{deal['id']}").json()["organization"]["id"] == harbor["id"]
    # Changing both, or clearing the contact, is fine.
    moved = patch(client, deal, organization_id=cobalt["id"], contact_id=None)
    assert moved["organization"]["id"] == cobalt["id"] and moved["contact"] is None


# Fields -------------------------------------------------------------------------------------


@pytest.mark.parametrize("value, ok", [(0, True), (100_000_000, True), (-1, False), (100_000_001, False), (1500.5, False), ("1500", False)])
def test_value_is_whole_dollars_from_0_to_100_million(client, make, value, ok):
    org = make.org()
    reply = client.post("/api/deals", json={"name": "D", "organization_id": org["id"], "value": value})
    assert (reply.status_code == 201) is ok


@pytest.mark.parametrize("probability", [-1, 101, 50.5])
def test_probability_is_a_whole_percent(client, make, probability):
    org = make.org()
    reply = client.post("/api/deals", json={"name": "D", "organization_id": org["id"], "value": 1, "probability": probability})
    assert reply.status_code == 422


def test_a_new_deal_takes_its_stages_probability_and_closes_in_30_days(make):
    deal = make.deal(make.org(), stage="proposal")
    assert deal["probability"] == 50  # STG-3
    assert deal["close_date"] == (TODAY + timedelta(days=30)).isoformat()


def test_a_new_deal_keeps_a_probability_entered_for_an_open_stage(make):
    assert make.deal(make.org(), stage="qualified", probability=40)["probability"] == 40


def test_a_new_deal_at_won_closes_today_at_100(make):
    deal = make.deal(make.org(), stage="won", probability=20)
    assert (deal["probability"], deal["close_date"]) == (100, TODAY.isoformat())


def test_a_new_deal_goes_to_the_top_of_its_column(make):
    org = make.org()
    first = make.deal(org, stage="proposal")
    second = make.deal(org, stage="proposal")
    elsewhere = make.deal(org, stage="new")
    assert second["position"] < first["position"]
    assert elsewhere["position"] == 1.0


def test_the_list_carries_organization_and_contact_names(client, make):
    org = make.org("Harbor & Pine Logistics")
    ana = make.contact(org, "Ana Silva")
    make.deal(org, ana)
    make.deal(org)
    listed = client.get("/api/deals").json()
    assert listed[0]["organization"] == {"id": org["id"], "name": "Harbor & Pine Logistics"}
    assert listed[0]["contact"] == {"id": ana["id"], "name": "Ana Silva"}
    assert listed[1]["contact"] is None
    assert set(listed[0]) == {"id", "name", "organization", "contact", "stage", "value", "probability",
                              "close_date", "position", "created_at", "updated_at"}


# The stage rules through PATCH ---------------------------------------------------------------------


def test_a_change_of_stage_takes_the_new_stages_usual_probability_and_is_recorded(client, make):
    deal = make.deal(make.org(), stage="proposal")
    changed = patch(client, deal, stage="negotiation")
    assert changed["probability"] == 75  # STG-4
    assert stage_changes(client, deal) == [("proposal", "negotiation")]  # STG-9


def test_a_change_of_stage_keeps_the_probability_sent(client, make):
    deal = make.deal(make.org(), stage="proposal")
    assert patch(client, deal, stage="negotiation", probability=80)["probability"] == 80


def test_a_hand_set_probability_survives_an_edit_of_another_field(client, make):
    deal = make.deal(make.org(), stage="proposal")
    patch(client, deal, probability=65)
    changed = patch(client, deal, name="Growth plan, 45 seats", value=52_000)
    assert changed["probability"] == 65  # STG-5
    assert patch(client, deal, stage="negotiation")["probability"] == 75  # until the stage changes


@pytest.mark.parametrize("stage, probability", [("won", 100), ("lost", 0)])
def test_won_and_lost_fix_the_probability_and_set_today(client, make, stage, probability):
    deal = make.deal(make.org(), stage="negotiation", close_date=LATER)
    changed = patch(client, deal, stage=stage, probability=42)
    assert changed["probability"] == probability  # STG-6
    assert changed["close_date"] == TODAY.isoformat()  # STG-7
    assert patch(client, changed, probability=50)["probability"] == probability


def test_won_keeps_the_close_date_sent_from_the_form(client, make):
    deal = make.deal(make.org(), stage="negotiation", close_date=LATER)
    assert patch(client, deal, stage="won", close_date=EARLIER)["close_date"] == EARLIER


def test_a_won_deals_close_date_can_be_corrected_by_hand(client, make):
    deal = patch(client, make.deal(make.org(), stage="negotiation"), stage="won")
    corrected = (TODAY - timedelta(days=3)).isoformat()
    assert patch(client, deal, close_date=corrected)["close_date"] == corrected
    assert stage_changes(client, deal) == [("negotiation", "won")]


def test_a_reopened_deal_keeps_its_close_date_and_shows_late(client, make, fake_clock):
    deal = patch(client, make.deal(make.org(), stage="negotiation"), stage="won")
    fake_clock.set(TODAY + timedelta(days=5))
    reopened = patch(client, deal, stage="negotiation")
    assert reopened["close_date"] == TODAY.isoformat()  # STG-8
    assert reopened["probability"] == 75
    assert date.fromisoformat(reopened["close_date"]) < fake_clock.today  # so it's late (LATE-1)


def test_one_entry_per_change_and_none_without_a_change_of_stage(client, make, fake_clock):
    deal = make.deal(make.org(), stage="new")
    patch(client, deal, stage="qualified")
    fake_clock.advance()
    patch(client, deal, name="Renamed", stage="qualified")  # stage sent, but not changed
    patch(client, deal, value=1)
    fake_clock.advance()
    patch(client, deal, stage="won")
    assert stage_changes(client, deal) == [("qualified", "won"), ("new", "qualified")]


def test_a_change_of_stage_puts_it_at_the_top_of_its_new_column(client, make):
    org = make.org()
    waiting = make.deal(org, stage="negotiation")
    moved = patch(client, make.deal(org, stage="proposal"), stage="negotiation")
    assert moved["position"] < waiting["position"]


def test_a_change_without_a_change_of_stage_keeps_its_place(client, make):
    deal = make.deal(make.org(), stage="proposal")
    assert patch(client, deal, value=10)["position"] == deal["position"]


# Deleting --------------------------------------------------------------------------------------------


def test_delete_impact_and_deleting_removes_activities_and_stage_history(client, make, engine):
    org = make.org()
    ana = make.contact(org)
    deal = make.deal(org, ana)
    patch(client, deal, stage="qualified")
    make.activity(deal=deal)
    make.activity(deal=deal)
    on_contact = make.activity(contact=ana)
    assert client.get(f"/api/deals/{deal['id']}/delete-impact").json() == {"activity_count": 2}

    assert client.delete(f"/api/deals/{deal['id']}").status_code == 204
    assert client.get(f"/api/deals/{deal['id']}").status_code == 404
    assert [e["id"] for e in client.get(f"/api/contacts/{ana['id']}/timeline").json()] == [on_contact["id"]]
    with engine.connect() as conn:
        assert conn.exec_driver_sql("SELECT count(*) FROM stage_changes").scalar() == 0


def test_missing_deal_gets_the_404_shape(client):
    for method, path in (("get", "/api/deals/999"), ("delete", "/api/deals/999"), ("get", "/api/deals/999/timeline"),
                         ("get", "/api/deals/999/delete-impact")):
        reply = getattr(client, method)(path)
        assert reply.status_code == 404
        assert reply.json() == {"detail": "Deal not found."}
    assert client.patch("/api/deals/999", json={"value": 1}).json() == {"detail": "Deal not found."}
