"""The business rules as pure functions: stages and probabilities (spec 1.2),
late deals (1.3), follow-up groups (1.5), card positions (2.5) and the funnel
(Concern 2). Nothing here touches the database.
"""

from collections.abc import Iterable
from datetime import date, timedelta

# STG-1: the stages in order. The first four are open, the last two closed.
STAGES: tuple[str, ...] = ("new", "qualified", "proposal", "negotiation", "won", "lost")
OPEN_STAGES: tuple[str, ...] = ("new", "qualified", "proposal", "negotiation")
CLOSED_STAGES: tuple[str, ...] = ("won", "lost")
STAGE_NAMES: dict[str, str] = {
    "new": "New",
    "qualified": "Qualified",
    "proposal": "Proposal",
    "negotiation": "Negotiation",
    "won": "Won",
    "lost": "Lost",
}

# STG-2: each stage's usual probability of close.
USUAL_PROBABILITY: dict[str, int] = {
    "new": 10,
    "qualified": 25,
    "proposal": 50,
    "negotiation": 75,
    "won": 100,
    "lost": 0,
}

# The funnel's steps, New to Won (DSH-5).
FUNNEL_STAGES: tuple[str, ...] = ("new", "qualified", "proposal", "negotiation", "won")

STATUSES: tuple[str, ...] = ("lead", "qualified", "customer")
ACTIVITY_TYPES: tuple[str, ...] = ("note", "call", "email")

NEW_DEAL_CLOSE_DAYS = 30
BOARD_CLOSED_WINDOW_DAYS = 30
RENUMBER_GAP = 0.000001


def is_open(stage: str) -> bool:
    return stage in OPEN_STAGES


def usual_probability(stage: str) -> int:
    return USUAL_PROBABILITY[stage]


def new_deal_fields(
    stage: str,
    today: date,
    probability: int | None = None,
    close_date: date | None = None,
) -> tuple[int, date]:
    """A new deal's probability and close date (STG-3, STG-6).

    The probability is the one entered for an open stage, or the stage's usual
    one. The close date is the one entered, or 30 days from today, or today
    when the deal is added at Won or Lost.
    """
    if not is_open(stage) or probability is None:
        probability = usual_probability(stage)
    if close_date is None:
        close_date = today if not is_open(stage) else today + timedelta(days=NEW_DEAL_CLOSE_DAYS)
    return probability, close_date


def apply_stage_change(
    *,
    old_stage: str,
    old_probability: int,
    old_close_date: date,
    new_stage: str,
    today: date,
    probability: int | None = None,
    close_date: date | None = None,
) -> tuple[int, date]:
    """The probability and close date after a change, with or without a change of stage.

    When the stage changes (STG-4, STG-6, STG-7, STG-8): the probability is the
    one sent, or the new stage's usual one; always 100 for Won and 0 for Lost.
    The close date is the one sent, or today when the new stage is Won or Lost,
    or kept as it was when the deal is reopened or moves between open stages.

    When the stage doesn't change (STG-5): a probability sent for an open deal
    is kept, and otherwise the deal keeps its own. A closed deal's stays fixed.
    The close date is the one sent, or kept (a won deal's can be corrected).
    """
    changed = new_stage != old_stage
    if not is_open(new_stage):
        new_probability = usual_probability(new_stage)
    elif probability is not None:
        new_probability = probability
    elif changed:
        new_probability = usual_probability(new_stage)
    else:
        new_probability = old_probability

    if close_date is not None:
        new_close_date = close_date
    elif changed and not is_open(new_stage):
        new_close_date = today
    else:
        new_close_date = old_close_date
    return new_probability, new_close_date


def is_late(stage: str, close_date: date, today: date) -> bool:
    """LATE-1: open, with a close date before today. Due today isn't late."""
    return is_open(stage) and close_date < today


def follow_up_group(follow_up_date: date, today: date) -> str:
    """ACT-3: `overdue`, `today` or `upcoming`."""
    if follow_up_date < today:
        return "overdue"
    if follow_up_date == today:
        return "today"
    return "upcoming"


def expected_value(value: int, probability: int) -> float:
    """STG-10: the deal's value times its probability of close."""
    return value * probability / 100


def month_start(day: date, back: int = 0) -> date:
    """The first day of the month `back` months before `day`'s month."""
    index = day.year * 12 + (day.month - 1) - back
    year, month = divmod(index, 12)
    return date(year, month + 1, 1)


def month_end(day: date) -> date:
    """The last day of `day`'s month."""
    return month_start(day, -1) - timedelta(days=1)


def closed_window_start(today: date) -> date:
    """BRD-1: the earliest close date of a won or lost deal shown on the board."""
    return today - timedelta(days=BOARD_CLOSED_WINDOW_DAYS)


def position_between(above: float | None, below: float | None) -> float:
    """A card's position from the cards above and below it.

    Halfway between two cards, one less than the card below at the top, one
    more than the card above at the bottom, and 1 in an empty column.
    """
    if above is None and below is None:
        return 1.0
    if above is None:
        return below - 1.0
    if below is None:
        return above + 1.0
    return (above + below) / 2


def needs_renumber(position: float, above: float | None, below: float | None) -> bool:
    """True when the new position is closer than 0.000001 to a neighbour."""
    return any(n is not None and abs(position - n) < RENUMBER_GAP for n in (above, below))


def funnel_reach(stage: str, history: Iterable[tuple[str, str]] = ()) -> str:
    """The furthest funnel step a deal has reached (Concern 2, spec 2.6).

    An open or won deal has reached every stage up to its own, so a won deal
    reaches all five steps. A lost deal has reached the furthest open stage in
    its stage history (`(from_stage, to_stage)` pairs); one with none has
    reached New.
    """
    if stage != "lost":
        return stage
    seen = {s for change in history for s in change if s in OPEN_STAGES}
    reached = [s for s in OPEN_STAGES if s in seen]
    return reached[-1] if reached else "new"


def funnel_steps_reached(furthest: str) -> tuple[str, ...]:
    """Every funnel step up to and including the furthest one reached."""
    return FUNNEL_STAGES[: FUNNEL_STAGES.index(furthest) + 1]
