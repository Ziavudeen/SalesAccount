"""Pydantic request and reply models for the API (spec 2.5), with the field
rules of spec 1.1."""

import re
from datetime import date, datetime
from typing import Annotated, Any, ClassVar, Literal

from pydantic import BaseModel, BeforeValidator, ConfigDict, Field, StringConstraints, model_validator


class Request(BaseModel):
    """A request body: unknown fields are refused."""

    model_config = ConfigDict(extra="forbid")


class Patch(Request):
    """A change: only the fields sent are changed. Fields in `REQUIRED` can't be
    cleared with null."""

    REQUIRED: ClassVar[tuple[str, ...]] = ()

    @model_validator(mode="after")
    def _required_not_cleared(self):
        for name in self.REQUIRED:
            if name in self.model_fields_set and getattr(self, name) is None:
                raise ValueError(f"{name} can't be empty")
        return self

    def changes(self) -> dict[str, Any]:
        return self.model_dump(include=self.model_fields_set)


def _blank_to_none(value: Any) -> Any:
    if isinstance(value, str) and not value.strip():
        return None
    return value


def text(max_length: int) -> Any:
    """Required text, trimmed, 1 to `max_length` characters."""
    return Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=max_length)]


def optional_text(max_length: int) -> Any:
    """Optional text, trimmed; blank becomes null."""
    return Annotated[
        Annotated[str, StringConstraints(strip_whitespace=True, max_length=max_length)] | None,
        BeforeValidator(_blank_to_none),
    ]


EMAIL = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _email(value: Any) -> Any:
    value = _blank_to_none(value)
    if value is None:
        return None
    if not isinstance(value, str):
        raise ValueError("Enter an email address")
    value = value.strip()
    if len(value) > 320 or not EMAIL.match(value):
        raise ValueError("Enter an email address, such as ana@example.com")
    return value


Email = Annotated[str | None, BeforeValidator(_email)]
Stage = Literal["new", "qualified", "proposal", "negotiation", "won", "lost"]
Status = Literal["lead", "qualified", "customer"]
ActivityType = Literal["note", "call", "email"]
Money = Annotated[int, Field(ge=0, le=100_000_000, strict=True)]
Probability = Annotated[int, Field(ge=0, le=100, strict=True)]
Id = Annotated[int, Field(ge=1, strict=True)]


class Ref(BaseModel):
    id: int
    name: str


# Settings ---------------------------------------------------------------------

Target = Annotated[int, Field(ge=1, le=1_000_000_000, strict=True)]


class SettingsIn(Request):
    monthly_target: Target


class SettingsOut(BaseModel):
    monthly_target: int


# Organizations ------------------------------------------------------------------


class OrganizationIn(Request):
    name: text(200)
    website: optional_text(300) = None
    industry: optional_text(100) = None
    notes: optional_text(5000) = None


class OrganizationPatch(Patch):
    REQUIRED: ClassVar[tuple[str, ...]] = ("name",)
    name: text(200) | None = None
    website: optional_text(300) = None
    industry: optional_text(100) = None
    notes: optional_text(5000) = None


class OrganizationOut(BaseModel):
    id: int
    name: str
    website: str | None
    industry: str | None
    notes: str | None
    created_at: datetime
    updated_at: datetime


class OrganizationListItem(OrganizationOut):
    contact_count: int
    open_deal_count: int
    open_pipeline_value: int


class OrganizationDeleteImpact(BaseModel):
    can_delete: bool
    deal_count: int
    contact_count: int


# Contacts -----------------------------------------------------------------------


class ContactIn(Request):
    name: text(200)
    email: Email = None
    phone: optional_text(50) = None
    job_title: optional_text(200) = None
    organization_id: Id | None = None
    status: Status = "lead"


class ContactPatch(Patch):
    REQUIRED: ClassVar[tuple[str, ...]] = ("name", "status")
    name: text(200) | None = None
    email: Email = None
    phone: optional_text(50) = None
    job_title: optional_text(200) = None
    organization_id: Id | None = None
    status: Status | None = None


class ContactOut(BaseModel):
    id: int
    name: str
    email: str | None
    phone: str | None
    job_title: str | None
    organization: Ref | None
    status: Status
    created_at: datetime
    updated_at: datetime


class ContactDeleteImpact(BaseModel):
    activity_count: int
    deal_count: int


# Deals --------------------------------------------------------------------------


class DealIn(Request):
    name: text(200)
    organization_id: Id
    contact_id: Id | None = None
    stage: Stage = "new"
    value: Money
    probability: Probability | None = None
    close_date: date | None = None


class DealPatch(Patch):
    REQUIRED: ClassVar[tuple[str, ...]] = ("name", "organization_id", "stage", "value", "close_date")
    name: text(200) | None = None
    organization_id: Id | None = None
    contact_id: Id | None = None
    stage: Stage | None = None
    value: Money | None = None
    probability: Probability | None = None
    close_date: date | None = None


class DealMove(Request):
    stage: Stage
    above_id: Id | None = None
    below_id: Id | None = None


class DealOut(BaseModel):
    id: int
    name: str
    organization: Ref
    contact: Ref | None
    stage: Stage
    value: int
    probability: int
    close_date: date
    position: float
    created_at: datetime
    updated_at: datetime


class DealDeleteImpact(BaseModel):
    activity_count: int


# Details with their linked records (LNK-5) ----------------------------------------------


class OrganizationDetail(OrganizationOut):
    contacts: list[ContactOut]
    deals: list[DealOut]


class ContactDetail(ContactOut):
    deals: list[DealOut]


class ContactSaved(ContactDetail):
    """After a change: how many deals they were removed from as main contact (LNK-4)."""

    removed_as_main_contact: int


# Activities and timelines -------------------------------------------------------------------


class ActivityIn(Request):
    type: ActivityType
    contact_id: Id | None = None
    deal_id: Id | None = None
    description: text(5000)
    occurred_at: datetime | None = None
    follow_up_date: date | None = None
    follow_up_done: bool = False

    @model_validator(mode="after")
    def _one_record(self):
        if (self.contact_id is None) == (self.deal_id is None):
            raise ValueError("An activity is logged on one contact or one deal")
        return self


class ActivityPatch(Patch):
    REQUIRED: ClassVar[tuple[str, ...]] = ("type", "description", "occurred_at", "follow_up_done")
    type: ActivityType | None = None
    description: text(5000) | None = None
    occurred_at: datetime | None = None
    follow_up_date: date | None = None
    follow_up_done: bool | None = None


class ActivityEntry(BaseModel):
    kind: Literal["activity"] = "activity"
    id: int
    type: ActivityType
    description: str
    occurred_at: datetime
    follow_up_date: date | None
    follow_up_done: bool
    contact: Ref | None
    deal: Ref | None
    organization: Ref | None


class StageChangeEntry(BaseModel):
    kind: Literal["stage_change"] = "stage_change"
    id: int
    from_stage: Stage
    to_stage: Stage
    occurred_at: datetime
    deal: Ref
    organization: Ref | None


TimelineEntry = Annotated[ActivityEntry | StageChangeEntry, Field(discriminator="kind")]


# The board and the dashboard -----------------------------------------------------------------


class BoardColumn(BaseModel):
    stage: Stage
    deals: list[DealOut]


class Board(BaseModel):
    columns: list[BoardColumn]


class MonthFigures(BaseModel):
    month: str
    revenue_won: int
    deals_won: int
    deals_lost: int


class StageFigures(BaseModel):
    stage: Stage
    deal_count: int
    value: int
    expected_value: int


class OpenPipeline(BaseModel):
    deal_count: int
    value: int
    expected_value: int
    by_stage: list[StageFigures]


class FunnelStep(BaseModel):
    stage: Stage
    deal_count: int
    value: int


class FunnelLost(BaseModel):
    deal_count: int
    value: int


class Funnel(BaseModel):
    stages: list[FunnelStep]
    lost: FunnelLost


class FollowUps(BaseModel):
    overdue: list[ActivityEntry]
    today: list[ActivityEntry]
    upcoming: list[ActivityEntry]


class Dashboard(BaseModel):
    today: date
    monthly_target: int
    months: list[MonthFigures]
    open_pipeline: OpenPipeline
    funnel: Funnel
    recent_activity: list[TimelineEntry]
    follow_ups: FollowUps
