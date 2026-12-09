"""The database: the engine, SQLite's settings, and the six tables (spec 2.4).

SQLAlchemy Core only, with no raw SQL in queries, so moving to Postgres later
is a change of connection plus migrations.
"""

from collections.abc import Iterator
from contextlib import contextmanager
from datetime import UTC, datetime
from pathlib import Path

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Connection,
    Date,
    DateTime,
    Engine,
    Float,
    ForeignKey,
    Index,
    Integer,
    MetaData,
    String,
    Table,
    Text,
    TypeDecorator,
    create_engine,
    event,
    func,
    inspect,
)

from backend.rules import ACTIVITY_TYPES, STAGES, STATUSES


class UTCDateTime(TypeDecorator):
    """A time stored in UTC without its zone, and read back as UTC."""

    impl = DateTime
    cache_ok = True

    def process_bind_param(self, value: datetime | None, dialect):
        if value is None:
            return None
        if value.tzinfo is None:
            raise ValueError("Times must carry their time zone.")
        return value.astimezone(UTC).replace(tzinfo=None)

    def process_result_value(self, value: datetime | None, dialect):
        if value is None:
            return None
        return value.replace(tzinfo=UTC)


def _one_of(column: str, values: tuple[str, ...]) -> str:
    quoted = ", ".join(f"'{v}'" for v in values)
    return f"{column} IN ({quoted})"


metadata = MetaData()

organizations = Table(
    "organizations",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String(200), nullable=False),
    Column("website", String(300)),
    Column("industry", String(100)),
    Column("notes", Text),
    Column("created_at", UTCDateTime, nullable=False),
    Column("updated_at", UTCDateTime, nullable=False),
)
Index("uq_organizations_name_lower", func.lower(organizations.c.name), unique=True)

contacts = Table(
    "contacts",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String(200), nullable=False),
    Column("email", String(320)),
    Column("phone", String(50)),
    Column("job_title", String(200)),
    Column(
        "organization_id",
        Integer,
        ForeignKey("organizations.id", ondelete="SET NULL"),
        index=True,
    ),
    Column("status", String(20), nullable=False),
    Column("created_at", UTCDateTime, nullable=False),
    Column("updated_at", UTCDateTime, nullable=False),
    CheckConstraint(_one_of("status", STATUSES), name="ck_contacts_status"),
)

deals = Table(
    "deals",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String(200), nullable=False),
    Column(
        "organization_id",
        Integer,
        ForeignKey("organizations.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    ),
    Column("contact_id", Integer, ForeignKey("contacts.id", ondelete="SET NULL"), index=True),
    Column("stage", String(20), nullable=False),
    Column("value", Integer, nullable=False),
    Column("probability", Integer, nullable=False),
    Column("close_date", Date, nullable=False),
    Column("position", Float, nullable=False),
    Column("created_at", UTCDateTime, nullable=False),
    Column("updated_at", UTCDateTime, nullable=False),
    CheckConstraint(_one_of("stage", STAGES), name="ck_deals_stage"),
    CheckConstraint("value >= 0 AND value <= 100000000", name="ck_deals_value"),
    CheckConstraint("probability >= 0 AND probability <= 100", name="ck_deals_probability"),
)
Index("ix_deals_stage_position", deals.c.stage, deals.c.position)
Index("ix_deals_close_date", deals.c.close_date)

activities = Table(
    "activities",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("type", String(10), nullable=False),
    Column("contact_id", Integer, ForeignKey("contacts.id", ondelete="CASCADE"), index=True),
    Column("deal_id", Integer, ForeignKey("deals.id", ondelete="CASCADE"), index=True),
    Column("description", Text, nullable=False),
    Column("occurred_at", UTCDateTime, nullable=False),
    Column("follow_up_date", Date),
    Column("follow_up_done", Boolean, nullable=False, default=False),
    Column("created_at", UTCDateTime, nullable=False),
    Column("updated_at", UTCDateTime, nullable=False),
    CheckConstraint(_one_of("type", ACTIVITY_TYPES), name="ck_activities_type"),
    CheckConstraint(
        "(contact_id IS NOT NULL AND deal_id IS NULL) OR (contact_id IS NULL AND deal_id IS NOT NULL)",
        name="ck_activities_one_record",
    ),
)
Index("ix_activities_occurred_at", activities.c.occurred_at)
Index("ix_activities_follow_up", activities.c.follow_up_done, activities.c.follow_up_date)

stage_changes = Table(
    "stage_changes",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("deal_id", Integer, ForeignKey("deals.id", ondelete="CASCADE"), nullable=False, index=True),
    Column("from_stage", String(20), nullable=False),
    Column("to_stage", String(20), nullable=False),
    Column("changed_at", UTCDateTime, nullable=False),
    CheckConstraint(_one_of("from_stage", STAGES), name="ck_stage_changes_from"),
    CheckConstraint(_one_of("to_stage", STAGES), name="ck_stage_changes_to"),
)
Index("ix_stage_changes_changed_at", stage_changes.c.changed_at)

settings = Table(
    "settings",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("monthly_target", Integer, nullable=False),
    CheckConstraint("id = 1", name="ck_settings_one_row"),
    CheckConstraint("monthly_target >= 1", name="ck_settings_target"),
)

TABLES = (organizations, contacts, deals, activities, stage_changes, settings)


def make_engine(db_path: Path | str) -> Engine:
    """An engine for the file, with foreign keys and WAL on every connection.

    Creates the file's folder if it's missing.
    """
    path = Path(db_path)
    path.parent.mkdir(parents=True, exist_ok=True)
    engine = create_engine(
        f"sqlite:///{path.as_posix()}",
        connect_args={"check_same_thread": False, "timeout": 10},
    )

    @event.listens_for(engine, "connect")
    def _on_connect(dbapi_connection, _record):
        # Let SQLAlchemy say when transactions start (below), instead of the
        # sqlite3 module starting them on its own.
        dbapi_connection.isolation_level = None
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys = ON")
        cursor.execute("PRAGMA journal_mode = WAL")
        cursor.execute("PRAGMA busy_timeout = 10000")
        cursor.close()

    @event.listens_for(engine, "begin")
    def _on_begin(connection):
        connection.exec_driver_sql("BEGIN")

    return engine


def create_schema(engine: Engine) -> None:
    metadata.create_all(engine)


def schema_exists(connection: Connection) -> bool:
    names = set(inspect(connection).get_table_names())
    return all(t.name in names for t in TABLES)


@contextmanager
def transaction(engine: Engine) -> Iterator[Connection]:
    """One transaction: committed when the block ends, rolled back on an error."""
    with engine.begin() as connection:
        yield connection
