"""Today and now. Services call these through the module (`clock.today()`), so
tests can replace them with fixed values."""

from datetime import UTC, date, datetime


def today() -> date:
    """The date on the computer Accountable runs on."""
    return date.today()


def now() -> datetime:
    """The time now, in UTC."""
    return datetime.now(UTC)
