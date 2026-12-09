"""PERF-2: with the large data set, every API request is answered in under 100 ms,
as the median of five after a warm-up."""

import statistics
import time

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select

from backend import seed
from backend.db import activities, contacts, deals
from backend.main import create_app
from backend.tests.conftest import TODAY

LIMIT_SECONDS = 0.100


@pytest.fixture(scope="module")
def large(tmp_path_factory):
    path = tmp_path_factory.mktemp("speed") / "large.db"
    with TestClient(create_app(path, load_sample_if_new=False)) as client:
        engine = client.app.state.engine
        seed.reset(engine, "large", TODAY)
        with engine.connect() as conn:
            busiest_contact = conn.execute(
                select(deals.c.contact_id).where(deals.c.contact_id.is_not(None))
                .group_by(deals.c.contact_id).order_by(func.count().desc()).limit(1)
            ).scalar_one()
            busiest_deal = conn.execute(
                select(activities.c.deal_id).where(activities.c.deal_id.is_not(None))
                .group_by(activities.c.deal_id).order_by(func.count().desc()).limit(1)
            ).scalar_one()
            busiest_org = conn.execute(
                select(contacts.c.organization_id).where(contacts.c.organization_id.is_not(None))
                .group_by(contacts.c.organization_id).order_by(func.count().desc()).limit(1)
            ).scalar_one()
        yield client, {"contact": busiest_contact, "deal": busiest_deal, "org": busiest_org}


def median_time(call) -> float:
    call()  # warm-up
    times = []
    for _ in range(5):
        started = time.perf_counter()
        reply = call()
        times.append(time.perf_counter() - started)
        assert reply.status_code < 300, reply.text
    return statistics.median(times)


GETS = [
    "/api/organizations",
    "/api/organizations/{org}",
    "/api/organizations/{org}/delete-impact",
    "/api/contacts",
    "/api/contacts/{contact}",
    "/api/contacts/{contact}/delete-impact",
    "/api/contacts/{contact}/timeline",
    "/api/deals",
    "/api/deals/{deal}",
    "/api/deals/{deal}/delete-impact",
    "/api/deals/{deal}/timeline",
    "/api/pipeline",
    "/api/dashboard",
    "/api/settings",
]


@pytest.mark.parametrize("path", GETS)
def test_every_get_is_under_100_ms(large, path):
    client, ids = large
    url = path.format(**ids)
    took = median_time(lambda: client.get(url))
    assert took < LIMIT_SECONDS, f"{url} took {took * 1000:.0f} ms"


def test_a_patch_to_a_deal_is_under_100_ms(large):
    client, ids = large
    values = iter(range(10_000, 20_000))
    took = median_time(lambda: client.patch(f"/api/deals/{ids['deal']}", json={"value": next(values)}))
    assert took < LIMIT_SECONDS, f"PATCH took {took * 1000:.0f} ms"


def test_a_move_is_under_100_ms(large):
    client, _ = large
    columns = {c["stage"]: c["deals"] for c in client.get("/api/pipeline").json()["columns"]}
    proposal = columns["proposal"]
    card = proposal[len(proposal) // 2]
    others = [d for d in proposal if d["id"] != card["id"]]
    spots = iter(range(1, len(others) - 1))

    def one_move():
        n = next(spots)
        return client.post(
            f"/api/deals/{card['id']}/move",
            json={"stage": "proposal", "above_id": others[n - 1]["id"], "below_id": others[n]["id"]},
        )

    took = median_time(one_move)
    assert took < LIMIT_SECONDS, f"move took {took * 1000:.0f} ms"
