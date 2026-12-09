"""The pipeline board (BRD-1) and moving a card (spec 2.5, "Moving a card")."""

from sqlalchemy import Connection, bindparam, or_, select, update

from backend import clock, rules
from backend.db import deals
from backend.errors import RuleBroken
from backend.services.deals import deal_dict, deal_row, deal_select, get_deal, record_stage_change


def get_board(conn: Connection) -> dict:
    """Every open deal, and the won and lost deals closed on or after 30 days
    before today, by position in each stage's column."""
    query = (
        deal_select()
        .where(
            or_(
                deals.c.stage.in_(rules.OPEN_STAGES),
                deals.c.close_date >= rules.closed_window_start(clock.today()),
            )
        )
        .order_by(deals.c.position, deals.c.id)
    )
    columns: dict[str, list[dict]] = {stage: [] for stage in rules.STAGES}
    for row in conn.execute(query):
        columns[row.stage].append(deal_dict(row))
    return {"columns": [{"stage": stage, "deals": columns[stage]} for stage in rules.STAGES]}


def _neighbour(conn: Connection, neighbour_id: int | None, stage: str, moving_id: int):
    if neighbour_id is None:
        return None
    row = conn.execute(select(deals.c.id, deals.c.stage, deals.c.position).where(deals.c.id == neighbour_id)).first()
    if row is None or row.stage != stage or row.id == moving_id:
        raise RuleBroken(
            "board_out_of_date",
            "The board changed before the move could be saved. It has been reloaded, so try again.",
        )
    return row


def _renumber(conn: Connection, stage: str, moving_id: int, above_id: int | None, below_id: int | None) -> float:
    """Number the column 1, 2, 3 and so on, with the moved card in its new place.
    Returns the moved card's new position."""
    order = conn.execute(
        select(deals.c.id).where(deals.c.stage == stage, deals.c.id != moving_id).order_by(deals.c.position, deals.c.id)
    ).scalars().all()
    if above_id is not None:
        order.insert(order.index(above_id) + 1, moving_id)
    elif below_id is not None:
        order.insert(order.index(below_id), moving_id)
    else:
        order.insert(0, moving_id)
    conn.execute(
        update(deals).where(deals.c.id == bindparam("deal_id")).values(position=bindparam("new_position")),
        [{"deal_id": deal_id, "new_position": float(n)} for n, deal_id in enumerate(order, start=1)],
    )
    return float(order.index(moving_id) + 1)


def move_deal(conn: Connection, deal_id: int, stage: str, above_id: int | None, below_id: int | None) -> dict:
    """Move a card between the cards now above and below it. If its stage changes,
    the stage rules apply as for a change, but it keeps the place it was dropped in."""
    row = deal_row(conn, deal_id)
    above = _neighbour(conn, above_id, stage, deal_id)
    below = _neighbour(conn, below_id, stage, deal_id)
    if above is not None and below is not None and above.position >= below.position:
        raise RuleBroken(
            "board_out_of_date",
            "The board changed before the move could be saved. It has been reloaded, so try again.",
        )

    now = clock.now()
    values: dict = {"stage": stage, "updated_at": now}
    if stage != row.stage:
        values["probability"], values["close_date"] = rules.apply_stage_change(
            old_stage=row.stage,
            old_probability=row.probability,
            old_close_date=row.close_date,
            new_stage=stage,
            today=clock.today(),
        )
        record_stage_change(conn, deal_id, row.stage, stage, now)

    position = rules.position_between(above.position if above else None, below.position if below else None)
    if rules.needs_renumber(position, above.position if above else None, below.position if below else None):
        conn.execute(update(deals).where(deals.c.id == deal_id).values(**values))
        _renumber(conn, stage, deal_id, above_id, below_id)
    else:
        conn.execute(update(deals).where(deals.c.id == deal_id).values(**values, position=position))
    return get_deal(conn, deal_id)
