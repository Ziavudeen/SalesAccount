"""Contacts: spec 1.1, LNK-1, LNK-4, LNK-5, DEL-4."""

import pytest


def test_saved_with_no_organization_starting_as_lead(make):
    ana = make.contact(None, "Ana Silva")
    assert ana["organization"] is None  # LNK-1
    assert ana["status"] == "lead"


def test_fields(client, make):
    org = make.org("Harbor & Pine Logistics")
    ana = make.contact(org, "Ana Silva", email="ana@harborpine.example", phone="+1 555 0101",
                       job_title="IT Director", status="customer")
    assert ana["organization"] == {"id": org["id"], "name": "Harbor & Pine Logistics"}
    assert (ana["email"], ana["phone"], ana["job_title"], ana["status"]) == (
        "ana@harborpine.example", "+1 555 0101", "IT Director", "customer")
    listed = client.get("/api/contacts").json()
    assert listed[0]["organization"]["name"] == "Harbor & Pine Logistics"


@pytest.mark.parametrize(
    "body",
    [
        {"name": "Ana", "email": "not-an-email"},
        {"name": "Ana", "email": "ana@nowhere"},
        {"name": "Ana", "status": "prospect"},
        {"name": ""},
        {"name": "Ana", "phone": "1" * 51},
        {"name": "Ana", "job_title": "j" * 201},
    ],
)
def test_bad_values_are_refused(client, body):
    assert client.post("/api/contacts", json=body).status_code == 422


def test_an_organization_that_doesnt_exist_is_refused(client):
    reply = client.post("/api/contacts", json={"name": "Ana", "organization_id": 999})
    assert reply.status_code == 404


def test_a_page_has_the_organization_and_their_deals(client, make):
    org = make.org()
    ana = make.contact(org)
    tom = make.contact(org, "Tom Okafor")
    theirs = make.deal(org, ana)
    make.deal(org, tom)
    page = client.get(f"/api/contacts/{ana['id']}").json()
    assert page["organization"]["id"] == org["id"]
    assert [d["id"] for d in page["deals"]] == [theirs["id"]]


def test_changing_organization_clears_them_as_main_contact_on_the_old_ones_deals_only(client, make):
    old = make.org("Harbor & Pine Logistics")
    new = make.org("Cobalt Freight")
    ana = make.contact(old)
    first = make.deal(old, ana)
    second = make.deal(old, ana)
    tom = make.contact(old, "Tom Okafor")
    toms = make.deal(old, tom)

    reply = client.patch(f"/api/contacts/{ana['id']}", json={"organization_id": new["id"]})
    assert reply.status_code == 200
    assert reply.json()["removed_as_main_contact"] == 2
    assert reply.json()["organization"]["id"] == new["id"]
    assert client.get(f"/api/deals/{first['id']}").json()["contact"] is None
    assert client.get(f"/api/deals/{second['id']}").json()["contact"] is None
    assert client.get(f"/api/deals/{toms['id']}").json()["contact"]["id"] == tom["id"]


def test_a_change_without_a_new_organization_clears_nothing(client, make):
    org = make.org()
    ana = make.contact(org)
    deal = make.deal(org, ana)
    reply = client.patch(f"/api/contacts/{ana['id']}", json={"organization_id": org["id"], "status": "customer"})
    assert reply.json()["removed_as_main_contact"] == 0
    assert client.get(f"/api/deals/{deal['id']}").json()["contact"]["id"] == ana["id"]


def test_removing_the_organization_also_clears_them(client, make):
    org = make.org()
    ana = make.contact(org)
    deal = make.deal(org, ana)
    reply = client.patch(f"/api/contacts/{ana['id']}", json={"organization_id": None})
    assert reply.json()["removed_as_main_contact"] == 1
    assert client.get(f"/api/deals/{deal['id']}").json()["contact"] is None


def test_name_and_status_can_not_be_cleared(client, make):
    ana = make.contact()
    assert client.patch(f"/api/contacts/{ana['id']}", json={"name": None}).status_code == 422
    assert client.patch(f"/api/contacts/{ana['id']}", json={"status": None}).status_code == 422


def test_delete_impact_and_deleting(client, make):
    org = make.org()
    ana = make.contact(org)
    deal = make.deal(org, ana)
    other_deal = make.deal(org, ana)
    make.activity(contact=ana)
    make.activity(contact=ana)
    on_deal = make.activity(deal=deal)
    assert client.get(f"/api/contacts/{ana['id']}/delete-impact").json() == {"activity_count": 2, "deal_count": 2}

    assert client.delete(f"/api/contacts/{ana['id']}").status_code == 204
    assert client.get(f"/api/contacts/{ana['id']}").status_code == 404
    for kept in (deal, other_deal):
        assert client.get(f"/api/deals/{kept['id']}").json()["contact"] is None
    timeline = client.get(f"/api/deals/{deal['id']}/timeline").json()
    assert [e["id"] for e in timeline] == [on_deal["id"]]


def test_missing_contact_gets_the_404_shape(client):
    for path in ("/api/contacts/999", "/api/contacts/999/delete-impact", "/api/contacts/999/timeline"):
        reply = client.get(path)
        assert reply.status_code == 404
        assert reply.json() == {"detail": "Contact not found."}
