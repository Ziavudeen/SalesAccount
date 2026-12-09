"""Organizations: add, read, change, delete (spec 1.1, LNK-5, DEL-2, DEL-3)."""

import pytest


def test_add_read_and_change(client, make):
    org = make.org("Harbor & Pine Logistics", website="harborpine.example", industry="Logistics", notes="Three depots.")
    assert org["name"] == "Harbor & Pine Logistics"
    assert org["website"] == "harborpine.example"
    assert org["created_at"].endswith("Z")

    reply = client.patch(f"/api/organizations/{org['id']}", json={"industry": "Freight", "notes": ""})
    assert reply.status_code == 200
    changed = client.get(f"/api/organizations/{org['id']}").json()
    assert changed["industry"] == "Freight"
    assert changed["notes"] is None  # blank becomes empty
    assert changed["name"] == "Harbor & Pine Logistics"  # only what was sent changed


@pytest.mark.parametrize("name", ["", "   ", "x" * 201, None])
def test_name_is_required_and_200_characters_at_most(client, name):
    assert client.post("/api/organizations", json={"name": name}).status_code == 422


def test_name_of_200_characters_is_fine(make):
    assert len(make.org("x" * 200)["name"]) == 200


def test_name_can_not_be_cleared(client, make):
    org = make.org()
    assert client.patch(f"/api/organizations/{org['id']}", json={"name": None}).status_code == 422


def test_name_is_unique_ignoring_capitals(client, make):
    make.org("Harbor & Pine Logistics")
    reply = client.post("/api/organizations", json={"name": "harbor & PINE logistics"})
    assert reply.status_code == 409
    assert reply.json() == {
        "detail": "There's already an organization called Harbor & Pine Logistics.",
        "code": "organization_name_taken",
    }
    other = make.org("Cobalt Freight")
    assert client.patch(f"/api/organizations/{other['id']}", json={"name": "HARBOR & pine logistics"}).status_code == 409
    # Changing only the capitals of its own name is fine.
    assert client.patch(f"/api/organizations/{other['id']}", json={"name": "COBALT Freight"}).status_code == 200


def test_field_lengths(client):
    assert client.post("/api/organizations", json={"name": "A", "website": "w" * 301}).status_code == 422
    assert client.post("/api/organizations", json={"name": "A", "industry": "i" * 101}).status_code == 422
    assert client.post("/api/organizations", json={"name": "A", "notes": "n" * 5001}).status_code == 422
    assert client.post("/api/organizations", json={"name": "A", "notes": "n" * 5000}).status_code == 201


def test_the_list_counts_only_open_deals(client, make):
    org = make.org("Harbor & Pine Logistics")
    make.contact(org, "Ana Silva")
    make.contact(org, "Tom Okafor")
    make.deal(org, stage="proposal", value=48_000)
    make.deal(org, stage="new", value=12_000)
    make.deal(org, stage="won", value=99_000)
    make.deal(org, stage="lost", value=5_000)
    empty = make.org("Cobalt Freight")

    listed = {o["id"]: o for o in client.get("/api/organizations").json()}
    assert listed[org["id"]]["contact_count"] == 2
    assert listed[org["id"]]["open_deal_count"] == 2
    assert listed[org["id"]]["open_pipeline_value"] == 60_000
    assert (listed[empty["id"]]["contact_count"], listed[empty["id"]]["open_deal_count"]) == (0, 0)
    assert listed[empty["id"]]["open_pipeline_value"] == 0


def test_a_page_has_its_contacts_and_deals(client, make):
    org = make.org()
    ana = make.contact(org, "Ana Silva", job_title="IT Director")
    deal = make.deal(org, ana)
    make.contact(None, "Somebody Else")
    page = client.get(f"/api/organizations/{org['id']}").json()
    assert [c["name"] for c in page["contacts"]] == ["Ana Silva"]
    assert page["contacts"][0]["job_title"] == "IT Director"
    assert [d["id"] for d in page["deals"]] == [deal["id"]]
    assert page["deals"][0]["contact"] == {"id": ana["id"], "name": "Ana Silva"}


def test_delete_impact_counts(client, make):
    org = make.org()
    make.contact(org)
    make.contact(org, "Tom Okafor")
    make.deal(org)
    assert client.get(f"/api/organizations/{org['id']}/delete-impact").json() == {
        "can_delete": False,
        "deal_count": 1,
        "contact_count": 2,
    }


def test_deleting_one_with_deals_is_refused_and_changes_nothing(client, make):
    org = make.org("Harbor & Pine Logistics")
    make.deal(org)
    make.deal(org)
    make.deal(org)
    reply = client.delete(f"/api/organizations/{org['id']}")
    assert reply.status_code == 409
    assert reply.json() == {
        "detail": "Harbor & Pine Logistics has 3 deals. Move them to another organization or delete them first.",
        "code": "organization_has_deals",
    }
    assert client.get(f"/api/organizations/{org['id']}").status_code == 200
    assert len(client.get("/api/deals").json()) == 3


def test_the_refusal_with_one_deal_says_it(client, make):
    org = make.org("Cobalt Freight")
    make.deal(org)
    assert client.delete(f"/api/organizations/{org['id']}").json()["detail"] == (
        "Cobalt Freight has 1 deal. Move it to another organization or delete it first."
    )


def test_deleting_one_without_deals_keeps_its_contacts_with_no_organization(client, make):
    org = make.org()
    ana = make.contact(org)
    assert client.get(f"/api/organizations/{org['id']}/delete-impact").json()["can_delete"] is True
    assert client.delete(f"/api/organizations/{org['id']}").status_code == 204
    assert client.get(f"/api/organizations/{org['id']}").status_code == 404
    assert client.get(f"/api/contacts/{ana['id']}").json()["organization"] is None


@pytest.mark.parametrize(
    "method, path",
    [
        ("get", "/api/organizations/999"),
        ("patch", "/api/organizations/999"),
        ("delete", "/api/organizations/999"),
        ("get", "/api/organizations/999/delete-impact"),
    ],
)
def test_missing_records_get_the_404_shape(client, method, path):
    kwargs = {"json": {"industry": "x"}} if method == "patch" else {}
    reply = getattr(client, method)(path, **kwargs)
    assert reply.status_code == 404
    assert reply.json() == {"detail": "Organization not found."}
