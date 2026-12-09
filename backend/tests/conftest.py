"""Each test gets its own temporary database, with today fixed at 2026-12-09."""

from collections.abc import Iterator
from datetime import UTC, date, datetime, time, timedelta
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from backend import clock
from backend.main import create_app

TODAY = date(2026, 12, 9)


class FakeClock:
    """Today and now, fixed, and moved on by hand."""

    def __init__(self, today: date):
        self.set(today)

    def set(self, today: date, hour: int = 12) -> None:
        self.today = today
        self.now = datetime.combine(today, time(hour)).astimezone(UTC)

    def advance(self, minutes: int = 1) -> datetime:
        self.now += timedelta(minutes=minutes)
        return self.now


@pytest.fixture(autouse=True)
def fake_clock(monkeypatch) -> FakeClock:
    fake = FakeClock(TODAY)
    monkeypatch.setattr(clock, "today", lambda: fake.today)
    monkeypatch.setattr(clock, "now", lambda: fake.now)
    return fake


@pytest.fixture(autouse=True)
def no_test_mode(monkeypatch):
    monkeypatch.delenv("ACCOUNTABLE_TEST_MODE", raising=False)
    monkeypatch.delenv("ACCOUNTABLE_DB_PATH", raising=False)


@pytest.fixture
def db_path(tmp_path: Path) -> Path:
    return tmp_path / "accountable-test.db"


@pytest.fixture
def client(db_path: Path) -> Iterator[TestClient]:
    """The API on an empty database (with only the target set)."""
    with TestClient(create_app(db_path, load_sample_if_new=False)) as test_client:
        yield test_client


@pytest.fixture
def sample_client(db_path: Path) -> Iterator[TestClient]:
    """The API on a new database, which loads the sample data."""
    with TestClient(create_app(db_path)) as test_client:
        yield test_client


@pytest.fixture
def engine(client: TestClient):
    """The database engine behind `client`."""
    return client.app.state.engine


class Make:
    """Small factories that add records through the API."""

    def __init__(self, client: TestClient):
        self.client = client
        self.count = 0

    def _post(self, path: str, body: dict) -> dict:
        reply = self.client.post(path, json=body)
        assert reply.status_code == 201, reply.text
        return reply.json()

    def org(self, name: str | None = None, **values) -> dict:
        self.count += 1
        return self._post("/api/organizations", {"name": name or f"Organization {self.count}", **values})

    def contact(self, organization: dict | None = None, name: str = "Ana Silva", **values) -> dict:
        body = {"name": name, "organization_id": organization["id"] if organization else None, **values}
        return self._post("/api/contacts", body)

    def deal(self, organization: dict, contact: dict | None = None, **values) -> dict:
        body = {
            "name": "Growth plan, 40 seats",
            "organization_id": organization["id"],
            "contact_id": contact["id"] if contact else None,
            "value": 48_000,
            **values,
        }
        return self._post("/api/deals", body)

    def activity(self, contact: dict | None = None, deal: dict | None = None, **values) -> dict:
        body = {
            "type": "call",
            "description": "Walked through pricing.",
            "contact_id": contact["id"] if contact else None,
            "deal_id": deal["id"] if deal else None,
            **values,
        }
        return self._post("/api/activities", body)


@pytest.fixture
def make(client: TestClient) -> Make:
    return Make(client)
