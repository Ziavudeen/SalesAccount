"""Timelines: ACT-5, ACT-6, ACT-7 and Concern 5."""


def kinds(entries):
    return [(e["kind"], e["id"]) for e in entries]


def test_a_deals_timeline_has_its_activities_and_stage_changes(client, make, fake_clock):
    org = make.org()
    deal = make.deal(org, stage="new")
    call = make.activity(deal=deal)
    fake_clock.advance()
    client.patch(f"/api/deals/{deal['id']}", json={"stage": "proposal"})
    fake_clock.advance()
    note = make.activity(deal=deal, type="note")
    make.activity(contact=make.contact(org))  # someone else's

    entries = client.get(f"/api/deals/{deal['id']}/timeline").json()
    assert [e["kind"] for e in entries] == ["activity", "stage_change", "activity"]
    assert entries[0]["id"] == note["id"] and entries[2]["id"] == call["id"]
    change = entries[1]
    assert (change["from_stage"], change["to_stage"]) == ("new", "proposal")
    assert change["deal"] == {"id": deal["id"], "name": deal["name"]}
    assert change["occurred_at"].endswith("Z")
    assert set(change) == {"kind", "id", "from_stage", "to_stage", "occurred_at", "deal", "organization"}


def test_a_contacts_timeline_has_theirs_and_their_deals(client, make, fake_clock):
    org = make.org()
    ana = make.contact(org, "Ana Silva")
    tom = make.contact(org, "Tom Okafor")
    hers = make.deal(org, ana, name="Growth plan, 40 seats", stage="new")
    his = make.deal(org, tom, name="Annual renewal")

    own = make.activity(contact=ana)
    fake_clock.advance()
    on_her_deal = make.activity(deal=hers)
    fake_clock.advance()
    client.patch(f"/api/deals/{hers['id']}", json={"stage": "qualified"})
    make.activity(deal=his)
    make.activity(contact=tom)

    entries = client.get(f"/api/contacts/{ana['id']}/timeline").json()
    assert [e["kind"] for e in entries] == ["stage_change", "activity", "activity"]
    assert entries[1]["id"] == on_her_deal["id"] and entries[2]["id"] == own["id"]
    # Entries from a deal carry its name, to link to it.
    assert entries[0]["deal"] == {"id": hers["id"], "name": "Growth plan, 40 seats"}
    assert entries[1]["deal"] == {"id": hers["id"], "name": "Growth plan, 40 seats"}
    assert entries[2]["deal"] is None and entries[2]["contact"]["id"] == ana["id"]


def test_deal_entries_move_when_the_main_contact_changes(client, make):
    org = make.org()
    ana = make.contact(org, "Ana Silva")
    tom = make.contact(org, "Tom Okafor")
    deal = make.deal(org, ana, stage="new")
    on_deal = make.activity(deal=deal)
    client.patch(f"/api/deals/{deal['id']}", json={"stage": "qualified"})

    client.patch(f"/api/deals/{deal['id']}", json={"contact_id": tom["id"]})
    assert client.get(f"/api/contacts/{ana['id']}/timeline").json() == []
    toms = client.get(f"/api/contacts/{tom['id']}/timeline").json()
    assert {e["kind"] for e in toms} == {"activity", "stage_change"}
    assert on_deal["id"] in [e["id"] for e in toms if e["kind"] == "activity"]


def test_newest_first_with_ties_broken_by_the_most_recently_created(client, make, fake_clock):
    ana = make.contact()
    same_time = "2026-12-08T15:30:00Z"
    first = make.activity(contact=ana, occurred_at=same_time)
    fake_clock.advance()
    second = make.activity(contact=ana, occurred_at=same_time)
    fake_clock.advance()
    older = make.activity(contact=ana, occurred_at="2026-12-01T09:00:00Z")
    fake_clock.advance()
    newest = make.activity(contact=ana, occurred_at="2026-12-09T08:00:00Z")
    ids = [e["id"] for e in client.get(f"/api/contacts/{ana['id']}/timeline").json()]
    assert ids == [newest["id"], second["id"], first["id"], older["id"]]
