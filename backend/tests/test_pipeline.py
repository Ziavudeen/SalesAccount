"""The board and moving a card: BRD-1, BRD-3 to BRD-5, STG-4 to STG-9."""

from datetime import timedelta

from backend.tests.conftest import TODAY


def board(client) -> dict[str, list[dict]]:
    return {c["stage"]: c["deals"] for c in client.get("/api/pipeline").json()["columns"]}


def ids(client, stage) -> list[int]:
    return [d["id"] for d in board(client)[stage]]


def move(client, deal, stage, above=None, below=None, expect=200):
    reply = client.post(
        f"/api/deals/{deal['id']}/move",
        json={"stage": stage, "above_id": above["id"] if above else None, "below_id": below["id"] if below else None},
    )
    assert reply.status_code == expect, reply.text
    return reply.json()


def history(client, deal):
    return [(e["from_stage"], e["to_stage"]) for e in client.get(f"/api/deals/{deal['id']}/timeline").json()
            if e["kind"] == "stage_change"]


def test_the_board_has_open_deals_and_only_those_closed_in_the_last_30_days(client, make):
    org = make.org()
    late_open = make.deal(org, stage="proposal", close_date=(TODAY - timedelta(days=200)).isoformat())
    won_day_30 = make.deal(org, stage="won", close_date=(TODAY - timedelta(days=30)).isoformat())
    make.deal(org, stage="won", close_date=(TODAY - timedelta(days=31)).isoformat())
    lost_day_30 = make.deal(org, stage="lost", close_date=(TODAY - timedelta(days=30)).isoformat())
    make.deal(org, stage="lost", close_date=(TODAY - timedelta(days=31)).isoformat())
    won_today = make.deal(org, stage="won")

    columns = client.get("/api/pipeline").json()["columns"]
    assert [c["stage"] for c in columns] == ["new", "qualified", "proposal", "negotiation", "won", "lost"]
    cards = {c["stage"]: [d["id"] for d in c["deals"]] for c in columns}
    assert cards["proposal"] == [late_open["id"]]
    assert sorted(cards["won"]) == sorted([won_day_30["id"], won_today["id"]])
    assert cards["lost"] == [lost_day_30["id"]]


def test_cards_are_in_position_order(client, make):
    org = make.org()
    first = make.deal(org, stage="new")
    second = make.deal(org, stage="new")  # a new deal goes to the top
    assert ids(client, "new") == [second["id"], first["id"]]
    card = board(client)["new"][0]
    assert card["organization"]["name"] == org["name"] and "probability" in card and "close_date" in card


def column(client, make, stage="proposal", count=3):
    org = make.org()
    deals = [make.deal(org, stage=stage) for _ in range(count)]
    return list(reversed(deals))  # in board order, top first


def test_moving_within_a_column_to_the_top_the_bottom_and_between(client, make):
    a, b, c = column(client, make)
    move(client, c, "proposal", above=None, below=a)
    assert ids(client, "proposal") == [c["id"], a["id"], b["id"]]
    move(client, c, "proposal", above=b, below=None)
    assert ids(client, "proposal") == [a["id"], b["id"], c["id"]]
    move(client, c, "proposal", above=a, below=b)
    assert ids(client, "proposal") == [a["id"], c["id"], b["id"]]


def test_a_move_within_a_column_records_nothing_and_keeps_a_hand_set_probability(client, make):
    a, b = column(client, make, count=2)
    client.patch(f"/api/deals/{b['id']}", json={"probability": 65})
    moved = move(client, b, "proposal", above=None, below=a)
    assert moved["probability"] == 65
    assert history(client, b) == []


def test_moving_to_another_column_applies_the_stage_rules_and_keeps_the_dropped_place(client, make):
    org = make.org()
    q = make.deal(org, stage="qualified")
    p2 = make.deal(org, stage="proposal")
    p1 = make.deal(org, stage="proposal")  # top of Proposal: p1, p2
    client.patch(f"/api/deals/{q['id']}", json={"probability": 30})
    moved = move(client, q, "proposal", above=p1, below=p2)
    assert moved["stage"] == "proposal" and moved["probability"] == 50  # STG-4
    assert ids(client, "proposal") == [p1["id"], q["id"], p2["id"]]  # BRD-3: where it was dropped
    assert ids(client, "qualified") == []
    assert history(client, q) == [("qualified", "proposal")]  # STG-9


def test_moving_to_the_bottom_of_another_column(client, make):
    org = make.org()
    n = make.deal(org, stage="new")
    p = make.deal(org, stage="proposal")
    move(client, n, "proposal", above=p, below=None)
    assert ids(client, "proposal") == [p["id"], n["id"]]


def test_moving_into_an_empty_column(client, make):
    n = make.deal(make.org(), stage="new")
    assert move(client, n, "negotiation")["probability"] == 75
    assert ids(client, "negotiation") == [n["id"]]


def test_moving_to_won_sets_today_and_back_keeps_it(client, make, fake_clock):
    org = make.org()
    deal = make.deal(org, stage="negotiation", close_date=(TODAY + timedelta(days=40)).isoformat())
    won = move(client, deal, "won")
    assert (won["probability"], won["close_date"]) == (100, TODAY.isoformat())  # STG-6, STG-7
    fake_clock.set(TODAY + timedelta(days=2))
    reopened = move(client, deal, "negotiation")
    assert (reopened["probability"], reopened["close_date"]) == (75, TODAY.isoformat())  # STG-8
    assert history(client, deal) == [("won", "negotiation"), ("negotiation", "won")]


def test_moving_to_lost(client, make):
    deal = make.deal(make.org(), stage="proposal")
    lost = move(client, deal, "lost")
    assert (lost["probability"], lost["close_date"]) == (0, TODAY.isoformat())


def test_a_neighbour_in_another_stage_is_a_409(client, make):
    org = make.org()
    deal = make.deal(org, stage="new")
    elsewhere = make.deal(org, stage="qualified")
    reply = client.post(f"/api/deals/{deal['id']}/move", json={"stage": "proposal", "above_id": elsewhere["id"], "below_id": None})
    assert reply.status_code == 409
    assert reply.json()["code"] == "board_out_of_date"
    assert ids(client, "new") == [deal["id"]]  # nothing changed
    assert history(client, deal) == []


def test_neighbours_in_the_wrong_order_are_a_409(client, make):
    a, b, c = column(client, make)
    move(client, c, "proposal", above=b, below=a, expect=409)


def test_renumbering_keeps_the_order(client, make, engine):
    org = make.org()
    bottom = make.deal(org, stage="proposal")
    top = make.deal(org, stage="proposal")
    expected = [top["id"], bottom["id"]]
    below = bottom
    # Keep dropping new cards just under the top card, halving the gap each time.
    for _ in range(30):
        card = make.deal(org, stage="new")
        move(client, card, "proposal", above=top, below=below)
        expected.insert(1, card["id"])
        below = card
    cards = board(client)["proposal"]
    assert [d["id"] for d in cards] == expected
    positions = [d["position"] for d in cards]
    assert positions == sorted(positions) and len(set(positions)) == len(positions)
    assert all(b - a >= 0.000001 for a, b in zip(positions, positions[1:]))


def test_positions_are_still_there_when_read_again(client, make):
    a, b, c = column(client, make)
    move(client, a, "proposal", above=c, below=None)
    first = ids(client, "proposal")
    assert first == [b["id"], c["id"], a["id"]]
    assert ids(client, "proposal") == first  # BRD-5
    assert [d["id"] for d in sorted((d for d in client.get("/api/deals").json() if d["stage"] == "proposal"),
                                    key=lambda d: d["position"])] == first


def test_moving_a_missing_deal_is_a_404(client):
    reply = client.post("/api/deals/999/move", json={"stage": "new"})
    assert reply.status_code == 404
    assert reply.json() == {"detail": "Deal not found."}
