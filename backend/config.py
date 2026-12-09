"""Settings from environment variables (spec 2.12)."""

import os
from dataclasses import dataclass
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent
DEFAULT_DB_PATH = BACKEND_DIR / "data" / "accountable.db"


@dataclass(frozen=True)
class Settings:
    db_path: Path
    api_port: int
    web_port: int
    test_mode: bool


def get_settings() -> Settings:
    """Read the settings now, so tests can change the environment between apps."""
    raw_path = os.environ.get("ACCOUNTABLE_DB_PATH")
    return Settings(
        db_path=Path(raw_path).resolve() if raw_path else DEFAULT_DB_PATH,
        api_port=int(os.environ.get("ACCOUNTABLE_API_PORT", "8000")),
        web_port=int(os.environ.get("ACCOUNTABLE_WEB_PORT", "5173")),
        test_mode=os.environ.get("ACCOUNTABLE_TEST_MODE") == "1",
    )
