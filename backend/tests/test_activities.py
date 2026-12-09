"""Activities: ACT-1, ACT-2, ACT-4, ACT-8, DEL-6."""

from datetime import timedelta

import pytest

from backend.tests.conftest import TODAY


def test_logged_on_a_contact_or_a_deal(client, make, fake_clock):
    org = make.org()
    ana = make.contact(org)
    deal = make.deal(org, ana)
    on_contact = make.activity(contact=ana, type="note", description="Budget approved.")
    on_deal = make.activity(deal=deal, type="email", description="Sent the proposal.", follow_up_date="2026-12-12")
    assert on_contact["contact"] == {"id": ana["id"], "name": "Ana Silva"} and on_contact["deal"] is None
    assert on_deal["deal"]["id"] == deal["id"] and on_deal["contact"] is None
    assert on_deal["organization"] == {"id": org["id"], "name": org["name"]}
    assert on_contact["occurred_at"] == fake_clock.now.isoformat().replace("+00:00", "Z")  # now unless given
    assert on_deal["follow_up_date"] == "2026-12-12" and on_deal["follow_up_done"] is False


@pytest.mark.parametrize("which", ["both", "neither"])
def test_never_on_both_or_neither(client, make, which):
    org = make.org()
    ana = make.contact(org)
    deal = make.deal(org, ana)
    body = {"type": "call", "description": "Hello"}
    if which == "both":
        body |= {"contact_id": ana["id"], "deal_id": deal["id"]}
    assert client.post("/api/activities", json=body).status_code == 422


def test_logging_on_a_missing_record_is_a_404(client):
    reply = client.post("/api/activities", json={"type": "call", "description": "x", "deal_id": 999})
    assert reply.status_code == 404
    assert reply.json() == {"detail": "Deal not found."}


@pytest.mark.parametrize("body", [{"type": "meeting"}, {"description": ""}, {"description": "d" * 5001}])
def test_bad_values_are_refused(client, make, body):
    ana = make.contact()
    assert client.post("/api/activities", json={"type": "call", "description": "x", "contact_id": ana["id"], **body}).status_code == 422


def test_type_description_time_follow_up_and_done_can_change(client, make):
    ana = make.contact()
    activity = make.activity(contact=ana)
    reply = client.patch(
        f"/api/activities/{activity['id']}",
        json={
            "type": "email",
            "description": "Sent the revised quote.",
            "occurred_at": "2026-12-08T15:30:00Z",
            "follow_up_date": "2026-12-10",
            "follow_up_done": True,
        },
    )
    assert reply.status_code == 200
    changed = reply.json()
    assert (changed["type"], changed["description"], changed["occurred_at"]) == (
        "email", "Sent the revised quote.", "2026-12-08T15:30:00Z")
    assert (changed["follow_up_date"], changed["follow_up_done"]) == ("2026-12-10", True)


@pytest.mark.parametrize("field", ["contact_id", "deal_id"])
def test_the_record_it_belongs_to_can_not_change(client, make, field):
    org = make.org()
    ana = make.contact(org)
    deal = make.deal(org, ana)
    activity = make.activity(contact=ana)
    target = deal["id"] if field == "deal_id" else make.contact(org, "Tom Okafor")["id"]
    assert client.patch(f"/api/activities/{activity['id']}", json={field: target}).status_code == 422
    assert client.get(f"/api/contacts/{ana['id']}/timeline").json()[0]["id"] == activity["id"]


def test_marked_done_and_not_done(client, make):
    activity = make.activity(contact=make.contact(), follow_up_date=(TODAY + timedelta(days=1)).isoformat())
    path = f"/api/activities/{activity['id']}"
    assert client.patch(path, json={"follow_up_done": True}).json()["follow_up_done"] is True
    assert client.patch(path, json={"follow_up_done": False}).json()["follow_up_done"] is False


def test_removing_the_follow_up_date_clears_done(client, make):
    activity = make.activity(contact=make.contact(), follow_up_date="2026-12-10", follow_up_done=True)
    assert activity["follow_up_done"] is True
    changed = client.patch(f"/api/activities/{activity['id']}", json={"follow_up_date": None}).json()
    assert (changed["follow_up_date"], changed["follow_up_done"]) == (None, False)


def test_deleting_removes_only_that_one(client, make):
    ana = make.contact()
    gone = make.activity(contact=ana)
    kept = make.activity(contact=ana)
    assert client.delete(f"/api/activities/{gone['id']}").status_code == 204
    assert [e["id"] for e in client.get(f"/api/contacts/{ana['id']}/timeline").json()] == [kept["id"]]
    assert client.delete(f"/api/activities/{gone['id']}").json() == {"detail": "Activity not found."}


def test_there_is_no_route_that_changes_or_deletes_a_stage_change_entry(client, make):
    deal = make.deal(make.org(), stage="new")
    client.patch(f"/api/deals/{deal['id']}", json={"stage": "qualified"})
    entry = next(e for e in client.get(f"/api/deals/{deal['id']}/timeline").json() if e["kind"] == "stage_change")

    writable = {
        (method, route.path)
        for route in client.app.routes
        for method in getattr(route, "methods", set())
        if method in {"POST", "PUT", "PATCH", "DELETE"}
    }
    assert not any("stage" in path for _, path in writable)
    for method in ("patch", "delete"):
        assert getattr(client, method)(f"/api/stage-changes/{entry['id']}").status_code in (404, 405)
        assert getattr(client, method)(f"/api/activities/{entry['id'] + 1000}").status_code in (404, 422)
