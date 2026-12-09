"""TGT-1: one monthly sales target."""

import pytest


def test_the_target_reads_60000_after_seeding(sample_client):
    assert sample_client.get("/api/settings").json() == {"monthly_target": 60_000}


def test_the_target_can_be_changed(client):
    reply = client.put("/api/settings", json={"monthly_target": 80_000})
    assert reply.status_code == 200
    assert reply.json() == {"monthly_target": 80_000}
    assert client.get("/api/settings").json() == {"monthly_target": 80_000}


@pytest.mark.parametrize("amount", [0, -100, 60_000.5, "60000", None])
def test_the_target_refuses_zero_negative_and_fractions(client, amount):
    reply = client.put("/api/settings", json={"monthly_target": amount})
    assert reply.status_code == 422
    assert client.get("/api/settings").json() == {"monthly_target": 60_000}


def test_the_target_refuses_unknown_fields(client):
    assert client.put("/api/settings", json={"monthly_target": 1, "currency": "EUR"}).status_code == 422
