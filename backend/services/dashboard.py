"""Every dashboard figure in one reply (DSH-2 to DSH-7), each group from one query,
worked out in Python so the SQL stays portable (spec 2.6)."""

from collections import defaultdict
from datetime import date

from sqlalchemy import Connection, and_, or_, select

from backend import clock, rules
from backend.rules import month_end, month_start
from backend.db import activities, deals, stage_changes
from backend.services import settings
from backend.services.timeline import activity_entry, activity_select, newest_first, stage_change_entry, stage_change_select

RECENT_COUNT = 10


def get_dashboard(conn: Connection) -> dict:
    today = clock.today()
    first_month = month_start(today, 11)
    last_day = month_end(today)
    in_months = and_(deals.c.close_date >= first_month, deals.c.close_date <= last_day)

    # The deals that any figure needs: every open deal, and those closed in the 12 months.
    rows = conn.execute(
        select(deals.c.id, deals.c.stage, deals.c.value, deals.c.probability, deals.c.close_date).where(
            or_(deals.c.stage.in_(rules.OPEN_STAGES), and_(deals.c.stage.in_(rules.CLOSED_STAGES), in_months))
        )
    ).all()

    return {
        "today": today,
        "monthly_target": settings.get_target(conn),
        "months": _months(rows, today),
        "open_pipeline": _open_pipeline(rows),
        "funnel": _funnel(conn, rows, first_month, last_day),
        "recent_activity": _recent_activity(conn),
        "follow_ups": _follow_ups(conn, today),
    }


def _months(rows, today: date) -> list[dict]:
    """DSH-3: the last 12 months, oldest first, each won or lost deal in the month of its close date."""
    starts = [month_start(today, back) for back in range(11, -1, -1)]
    months = {(m.year, m.month): {"revenue_won": 0, "deals_won": 0, "deals_lost": 0} for m in starts}
    for _id, stage, value, _probability, close_date in rows:
        if stage == "won" or stage == "lost":
            month = months.get((close_date.year, close_date.month))
            if month is None:
                continue
            if stage == "won":
                month["revenue_won"] += value
                month["deals_won"] += 1
            else:
                month["deals_lost"] += 1
    return [{"month": f"{year:04d}-{month:02d}", **figures} for (year, month), figures in months.items()]


def _open_pipeline(rows) -> dict:
    """DSH-4: the open deals, their value and expected revenue, in total and by stage."""
    by_stage = {stage: {"deal_count": 0, "value": 0, "expected": 0.0} for stage in rules.OPEN_STAGES}
    for _id, stage, value, probability, _close in rows:
        figures = by_stage.get(stage)
        if figures is not None:
            figures["deal_count"] += 1
            figures["value"] += value
            figures["expected"] += value * probability / 100
    return {
        "deal_count": sum(f["deal_count"] for f in by_stage.values()),
        "value": sum(f["value"] for f in by_stage.values()),
        "expected_value": round(sum(f["expected"] for f in by_stage.values())),
        "by_stage": [
            {"stage": stage, "deal_count": f["deal_count"], "value": f["value"], "expected_value": round(f["expected"])}
            for stage, f in by_stage.items()
        ],
    }


def _funnel(conn: Connection, rows, first_month: date, last_day: date) -> dict:
    """DSH-5 (Concern 2): for the deals open or closed in the 12 months, how many
    and how much reached each stage from New to Won, with Lost beside it."""
    lost_ids = [row.id for row in rows if row.stage == "lost"]
    history: dict[int, list[tuple[str, str]]] = defaultdict(list)
    if lost_ids:
        lost_in_months = select(deals.c.id).where(
            deals.c.stage == "lost", deals.c.close_date >= first_month, deals.c.close_date <= last_day
        )
        for change in conn.execute(
            select(stage_changes.c.deal_id, stage_changes.c.from_stage, stage_changes.c.to_stage).where(
                stage_changes.c.deal_id.in_(lost_in_months)
            )
        ):
            history[change.deal_id].append((change.from_stage, change.to_stage))

    # Count each deal once at the furthest step it reached, then add up from Won
    # back to New, since a deal that reached a step reached every one before it.
    step_index = {stage: n for n, stage in enumerate(rules.FUNNEL_STAGES)}
    furthest_count = [0] * len(rules.FUNNEL_STAGES)
    furthest_value = [0] * len(rules.FUNNEL_STAGES)
    lost = {"deal_count": 0, "value": 0}
    for deal_id, stage, value, _probability, _close in rows:
        if stage == "lost":
            n = step_index[rules.funnel_reach("lost", history.get(deal_id, ()))]
            lost["deal_count"] += 1
            lost["value"] += value
        else:
            n = step_index[stage]
        furthest_count[n] += 1
        furthest_value[n] += value
    stages = []
    count = value = 0
    for n in range(len(rules.FUNNEL_STAGES) - 1, -1, -1):
        count += furthest_count[n]
        value += furthest_value[n]
        stages.append({"stage": rules.FUNNEL_STAGES[n], "deal_count": count, "value": value})
    return {"stages": stages[::-1], "lost": lost}


def _recent_activity(conn: Connection) -> list[dict]:
    """DSH-6: the 10 latest activities and stage changes, leaving out activities dated in the future."""
    recent_activities = conn.execute(
        activity_select()
        .where(activities.c.occurred_at <= clock.now())
        .order_by(activities.c.occurred_at.desc(), activities.c.created_at.desc(), activities.c.id.desc())
        .limit(RECENT_COUNT)
    )
    recent_changes = conn.execute(
        stage_change_select().order_by(stage_changes.c.changed_at.desc(), stage_changes.c.id.desc()).limit(RECENT_COUNT)
    )
    entries = [activity_entry(r) for r in recent_activities] + [stage_change_entry(r) for r in recent_changes]
    return newest_first(entries)[:RECENT_COUNT]


def _follow_ups(conn: Connection, today: date) -> dict:
    """DSH-7: every follow-up not marked done: overdue (oldest first), due today,
    and upcoming (soonest first)."""
    rows = conn.execute(
        activity_select()
        .where(activities.c.follow_up_date.is_not(None), activities.c.follow_up_done.is_(False))
        .order_by(activities.c.follow_up_date, activities.c.occurred_at, activities.c.id)
    )
    groups: dict[str, list[dict]] = {"overdue": [], "today": [], "upcoming": []}
    for row in rows:
        entry = activity_entry(row)
        entry.pop("_created_at")
        groups[rules.follow_up_group(row.follow_up_date, today)].append(entry)
    return groups
