from datetime import date, timedelta

import pytest

from backend import rules

TODAY = date(2026, 12, 9)
EARLIER = date(2026, 11, 2)


# STG-1 and STG-2 -------------------------------------------------------------


def test_stage_table_matches_stg_1_and_stg_2():
    assert rules.STAGES == ("new", "qualified", "proposal", "negotiation", "won", "lost")
    assert rules.OPEN_STAGES == ("new", "qualified", "proposal", "negotiation")
    assert rules.CLOSED_STAGES == ("won", "lost")
    assert [rules.STAGE_NAMES[s] for s in rules.STAGES] == ["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"]
    assert [rules.usual_probability(s) for s in rules.STAGES] == [10, 25, 50, 75, 100, 0]


@pytest.mark.parametrize("stage, expected", [("new", True), ("negotiation", True), ("won", False), ("lost", False)])
def test_is_open(stage, expected):
    assert rules.is_open(stage) is expected


# STG-3: a new deal ---------------------------------------------------------------


def test_new_deal_takes_its_stages_usual_probability_and_30_days():
    assert rules.new_deal_fields("proposal", TODAY) == (50, TODAY + timedelta(days=30))


def test_new_deal_keeps_a_probability_entered_for_an_open_stage():
    assert rules.new_deal_fields("qualified", TODAY, probability=40)[0] == 40


@pytest.mark.parametrize("stage, probability", [("won", 100), ("lost", 0)])
def test_new_deal_at_won_or_lost_is_fixed_and_closes_today(stage, probability):
    assert rules.new_deal_fields(stage, TODAY, probability=55) == (probability, TODAY)


def test_new_deal_keeps_a_close_date_entered():
    assert rules.new_deal_fields("won", TODAY, close_date=EARLIER)[1] == EARLIER


# STG-4 to STG-8: changing a deal ----------------------------------------------------------


def change(old_stage, new_stage, old_probability=None, old_close=EARLIER, **sent):
    if old_probability is None:
        old_probability = rules.usual_probability(old_stage)
    return rules.apply_stage_change(
        old_stage=old_stage,
        old_probability=old_probability,
        old_close_date=old_close,
        new_stage=new_stage,
        today=TODAY,
        **sent,
    )


def test_a_change_of_stage_takes_the_new_stages_usual_probability():
    assert change("qualified", "proposal", old_probability=33)[0] == 50  # STG-4


def test_a_change_of_stage_takes_the_probability_sent():
    assert change("qualified", "proposal", probability=60)[0] == 60  # STG-4, edited in the form


@pytest.mark.parametrize("stage, probability", [("won", 100), ("lost", 0)])
def test_won_and_lost_are_always_100_and_0_whatever_is_sent(stage, probability):
    assert change("negotiation", stage, probability=42)[0] == probability  # STG-6
    assert change(stage, stage, probability=42)[0] == probability


def test_a_hand_set_probability_is_kept_while_the_stage_doesnt_change():
    assert change("proposal", "proposal", old_probability=65)[0] == 65  # STG-5
    assert change("proposal", "proposal", old_probability=65, probability=70)[0] == 70


@pytest.mark.parametrize("stage", ["won", "lost"])
def test_moving_to_won_or_lost_sets_the_close_date_to_today(stage):
    assert change("negotiation", stage)[1] == TODAY  # STG-7


def test_moving_to_won_keeps_a_close_date_sent():
    assert change("negotiation", "won", close_date=EARLIER)[1] == EARLIER  # STG-7, edited in the form


def test_reopening_keeps_the_close_date():
    assert change("won", "negotiation", old_close=EARLIER) == (75, EARLIER)  # STG-8


def test_moving_between_open_stages_keeps_the_close_date():
    assert change("new", "qualified", old_close=EARLIER)[1] == EARLIER


def test_a_won_deals_close_date_can_be_corrected():
    corrected = TODAY - timedelta(days=3)
    assert change("won", "won", old_close=TODAY, close_date=corrected)[1] == corrected


# LATE-1 --------------------------------------------------------------------------------


def test_late():
    yesterday = TODAY - timedelta(days=1)
    assert rules.is_late("proposal", yesterday, TODAY) is True
    assert rules.is_late("proposal", TODAY, TODAY) is False
    assert rules.is_late("proposal", TODAY + timedelta(days=1), TODAY) is False
    assert rules.is_late("won", yesterday, TODAY) is False
    assert rules.is_late("lost", yesterday, TODAY) is False


# ACT-3 ---------------------------------------------------------------------------------


def test_follow_up_groups_around_today():
    assert rules.follow_up_group(TODAY - timedelta(days=1), TODAY) == "overdue"
    assert rules.follow_up_group(TODAY, TODAY) == "today"
    assert rules.follow_up_group(TODAY + timedelta(days=1), TODAY) == "upcoming"


# STG-10 --------------------------------------------------------------------------------


def test_expected_value():
    assert rules.expected_value(48_000, 50) == 24_000
    assert rules.expected_value(12_345, 25) == pytest.approx(3_086.25)
    assert rules.expected_value(10_000, 0) == 0


# Positions -----------------------------------------------------------------------------


def test_positions():
    assert rules.position_between(None, None) == 1.0  # empty column
    assert rules.position_between(None, 3.0) == 2.0  # top
    assert rules.position_between(5.0, None) == 6.0  # bottom
    assert rules.position_between(2.0, 3.0) == 2.5  # between


def test_when_to_renumber():
    assert rules.needs_renumber(2.5, 2.0, 3.0) is False
    assert rules.needs_renumber(1.0000004, 1.0, 1.0000008) is True
    assert rules.needs_renumber(5.0, None, None) is False
    gap = 1.0
    above = 1.0
    halvings = 0
    while not rules.needs_renumber(rules.position_between(above, above + gap), above, above + gap):
        gap /= 2
        halvings += 1
    assert halvings > 15  # many moves into the same gap before the column is renumbered


# The funnel (Concern 2) ---------------------------------------------------------------


def test_funnel_reach_of_open_and_won_deals():
    assert rules.funnel_reach("proposal") == "proposal"
    assert rules.funnel_steps_reached("proposal") == ("new", "qualified", "proposal")
    assert rules.funnel_reach("won") == "won"
    assert rules.funnel_steps_reached("won") == rules.FUNNEL_STAGES


def test_funnel_reach_of_a_lost_deal_with_history():
    history = [("new", "qualified"), ("qualified", "negotiation"), ("negotiation", "lost")]
    assert rules.funnel_reach("lost", history) == "negotiation"


def test_funnel_reach_of_a_lost_deal_that_was_reopened_and_lost_again_is_its_furthest():
    history = [("new", "proposal"), ("proposal", "lost"), ("lost", "qualified"), ("qualified", "lost")]
    assert rules.funnel_reach("lost", history) == "proposal"


def test_funnel_reach_of_a_lost_deal_with_no_history_is_new():
    assert rules.funnel_reach("lost", []) == "new"


def test_funnel_reach_of_a_deal_created_past_new_counts_the_stages_before():
    # Created at Proposal and lost from there: it reached New, Qualified and Proposal.
    furthest = rules.funnel_reach("lost", [("proposal", "lost")])
    assert rules.funnel_steps_reached(furthest) == ("new", "qualified", "proposal")
    assert rules.funnel_steps_reached(rules.funnel_reach("negotiation")) == ("new", "qualified", "proposal", "negotiation")
