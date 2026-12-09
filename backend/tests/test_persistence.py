"""RUN-3 and SMP-1: data is kept, and the sample data loads only into a new file."""

from fastapi.testclient import TestClient
from sqlalchemy import func, insert, select

from backend.db import deals, organizations
from backend.main import create_app


def count_orgs(app) -> int:
    with app.state.engine.connect() as conn:
        return conn.execute(select(func.count()).select_from(organizations)).scalar_one()


def test_a_new_file_gets_the_sample_data_on_first_start(db_path):
    assert not db_path.exists()
    with TestClient(create_app(db_path)) as client:
        assert count_orgs(client.app) == 20
        assert client.get("/api/settings").json() == {"monthly_target": 60_000}


def test_changes_are_kept_after_the_app_starts_again(db_path, fake_clock):
    with TestClient(create_app(db_path)) as client:
        client.put("/api/settings", json={"monthly_target": 75_000})
        with client.app.state.engine.begin() as conn:
            conn.execute(insert(organizations).values(name="Kept Ltd", created_at=fake_clock.now, updated_at=fake_clock.now))

    with TestClient(create_app(db_path)) as client:
        assert client.get("/api/settings").json() == {"monthly_target": 75_000}
        assert count_orgs(client.app) == 21


def test_starting_on_a_file_with_data_doesnt_reload_the_sample_data(db_path):
    with TestClient(create_app(db_path)) as client:
        with client.app.state.engine.begin() as conn:
            conn.execute(deals.delete())
            conn.execute(organizations.delete())
        assert count_orgs(client.app) == 0

    # Even with every organization deleted, the user's database is never reseeded.
    with TestClient(create_app(db_path)) as client:
        assert count_orgs(client.app) == 0


def test_the_reset_route_is_absent_without_test_mode(db_path):
    with TestClient(create_app(db_path, test_mode=False)) as client:
        assert client.post("/api/test/reset", json={"size": "sample"}).status_code == 404


def test_the_reset_route_works_in_test_mode(db_path, monkeypatch):
    monkeypatch.setenv("ACCOUNTABLE_TEST_MODE", "1")
    with TestClient(create_app(db_path)) as client:
        client.put("/api/settings", json={"monthly_target": 90_000})
        reply = client.post("/api/test/reset", json={"size": "sample"})
        assert reply.status_code == 200
        assert reply.json()["counts"]["deals"] == 45
        assert client.get("/api/settings").json() == {"monthly_target": 60_000}
