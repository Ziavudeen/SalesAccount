"""Sample data (SMP-1 to SMP-5).

    python -m backend.seed            the sample data
    python -m backend.seed --large    the large generated set, for speed checks

The sample set is built by design rather than drawn at random: the deals'
stages and close months are fixed first, so the counts of SMP-3 always hold,
then each deal gets its stage history, contacts at organizations with won
deals become customers, and the activities and follow-ups are placed around
today. The fixed random seed only picks names, values within each band and
times of day, so two loads on the same day are identical (SMP-4).

Loading rebuilds the tables and fills them in one transaction, in the same
file, so a running app sees the new data on its next request (RUN-4).
"""

import argparse
import random
import sys
from collections import Counter, defaultdict
from dataclasses import dataclass, field
from datetime import UTC, date, datetime, time, timedelta

from sqlalchemy import Engine, func, insert, select

from backend import clock, rules
from backend import seed_data as data
from backend.db import (
    activities,
    contacts,
    deals,
    metadata,
    organizations,
    settings,
    stage_changes,
    transaction,
)
from backend.services import settings as settings_service

SEED = 20261209
SAMPLE_TARGET = 60_000


class SeedError(Exception):
    """The generated data broke one of its own rules. Nothing was loaded."""


@dataclass
class Dataset:
    organizations: list[dict] = field(default_factory=list)
    contacts: list[dict] = field(default_factory=list)
    deals: list[dict] = field(default_factory=list)
    stage_changes: list[dict] = field(default_factory=list)
    activities: list[dict] = field(default_factory=list)
    monthly_target: int = SAMPLE_TARGET


# Dates ------------------------------------------------------------------------


month_start = rules.month_start
month_end = rules.month_end


def months_of_dashboard(today: date) -> list[date]:
    """The first days of the dashboard's 12 months, oldest first (DSH-3)."""
    return [month_start(today, back) for back in range(11, -1, -1)]


class Builder:
    def __init__(self, today: date, seed: int):
        self.today = today
        self.rng = random.Random(seed)
        self.out = Dataset()
        self.names_used: Counter[str] = Counter()

    def day_between(self, start: date, end: date) -> date:
        if end < start:
            return end
        return start + timedelta(days=self.rng.randint(0, (end - start).days))

    def days_between(self, start: date, end: date, count: int) -> list[date]:
        return sorted(self.day_between(start, end) for _ in range(count))

    def stamp(self, day: date) -> datetime:
        """A time during the working day on `day`, in UTC. On today itself, just
        after midnight, so nothing in the sample is dated in the future."""
        if day >= self.today:
            local = datetime.combine(self.today, time(0, 5))
        else:
            local = datetime.combine(day, time(self.rng.randint(8, 17), self.rng.randrange(0, 60, 5)))
        return local.astimezone(UTC)

    @staticmethod
    def increasing(stamps: list[datetime]) -> list[datetime]:
        """The same times, nudged so each is later than the one before."""
        result: list[datetime] = []
        for s in stamps:
            if result and s <= result[-1]:
                s = result[-1] + timedelta(minutes=7)
            result.append(s)
        return result

    def money(self, low: int, high: int) -> int:
        """A whole-dollar amount in the band, in steps of $500."""
        return self.rng.randint(low // 500, high // 500) * 500

    def deal_name(self, value: int) -> str:
        """A name that fits the value, preferring the ones used least so far."""
        fits = [d[0] for d in data.DEAL_NAMES if d[1] <= value <= d[2]] or [d[0] for d in data.DEAL_NAMES]
        fewest = min(self.names_used[n] for n in fits)
        name = self.rng.choice([n for n in fits if self.names_used[n] == fewest])
        self.names_used[name] += 1
        if "{n}" in name:
            fewest, most, step = data.SEATS[name.split(",")[0]]
            name = name.format(n=self.rng.randrange(fewest, most + 1, step))
        return name

    # Deals and their histories ---------------------------------------------------

    def path_to(self, stage: str, reach: str | None = None) -> list[str]:
        """The stages a deal went through to get where it is, starting at New."""
        last_open = reach if stage == "lost" else ("negotiation" if stage == "won" else stage)
        path = list(rules.OPEN_STAGES[: rules.OPEN_STAGES.index(last_open) + 1])
        if len(path) >= 3 and self.rng.random() < 0.2:
            path.pop(self.rng.randrange(1, len(path) - 1))  # a deal that skipped a stage
        if stage in rules.CLOSED_STAGES:
            path.append(stage)
        return path

    def add_deal(self, plan: dict, org_id: int, contact_id: int | None) -> None:
        deal_id = len(self.out.deals) + 1
        stage, close_date = plan["stage"], plan["close_date"]
        path = self.path_to(stage, plan.get("reach"))
        moves = len(path) - 1

        if stage in rules.CLOSED_STAGES:
            created = close_date - timedelta(days=self.rng.randint(25, 110))
            move_days = self.days_between(created + timedelta(days=1), close_date - timedelta(days=1), moves - 1)
            move_days.append(close_date)
        else:
            created = self.today - timedelta(days=self.rng.randint(30, 160))
            move_days = self.days_between(created + timedelta(days=1), self.today - timedelta(days=1), moves)

        stamps = self.increasing([self.stamp(created)] + [self.stamp(d) for d in move_days])
        for (from_stage, to_stage), changed_at in zip(zip(path, path[1:]), stamps[1:], strict=True):
            self.out.stage_changes.append(
                {
                    "id": len(self.out.stage_changes) + 1,
                    "deal_id": deal_id,
                    "from_stage": from_stage,
                    "to_stage": to_stage,
                    "changed_at": changed_at,
                }
            )
        self.out.deals.append(
            {
                "id": deal_id,
                "name": self.deal_name(plan["value"]),
                "organization_id": org_id,
                "contact_id": contact_id,
                "stage": stage,
                "value": plan["value"],
                "probability": rules.usual_probability(stage),
                "close_date": close_date,
                "position": 0.0,
                "created_at": stamps[0],
                "updated_at": stamps[-1],
            }
        )

    def set_positions(self) -> None:
        """Each column ordered by close date, numbered 1, 2, 3 and so on."""
        by_stage: dict[str, list[dict]] = defaultdict(list)
        for deal in self.out.deals:
            by_stage[deal["stage"]].append(deal)
        for column in by_stage.values():
            column.sort(key=lambda d: (d["close_date"], d["id"]))
            for position, deal in enumerate(column, start=1):
                deal["position"] = float(position)

    # Activities --------------------------------------------------------------

    def window(self, record: tuple[str, dict]) -> tuple[date, date]:
        """The days an activity on this record can fall on: the past year, up to
        yesterday, and within a deal's life."""
        kind, row = record
        yesterday = self.today - timedelta(days=1)
        low = self.today - timedelta(days=360)
        high = yesterday
        if kind == "deal":
            low = max(low, row["created_at"].astimezone().date() + timedelta(days=1))
            if row["stage"] in rules.CLOSED_STAGES:
                high = min(high, row["close_date"])
        return min(low, high), high

    def add_activity(
        self,
        record: tuple[str, dict],
        kind: str,
        description: str,
        day: date,
        follow_up_date: date | None = None,
        done: bool = False,
    ) -> None:
        when = self.stamp(day)
        self.out.activities.append(
            {
                "type": kind,
                "contact_id": record[1]["id"] if record[0] == "contact" else None,
                "deal_id": record[1]["id"] if record[0] == "deal" else None,
                "description": description,
                "occurred_at": when,
                "follow_up_date": follow_up_date,
                "follow_up_done": done,
                "created_at": when,
                "updated_at": when,
            }
        )

    def plain_activity(self, record: tuple[str, dict]) -> None:
        kind = self.rng.choices(rules.ACTIVITY_TYPES, weights=(35, 35, 30))[0]
        low, high = self.window(record)
        self.add_activity(record, kind, self.rng.choice(data.ACTIVITY_TEXTS[kind]), self.day_between(low, high))

    def follow_up(self, record: tuple[str, dict], due: date | None, done: bool) -> None:
        kind, text = self.rng.choice(data.FOLLOW_UP_TEXTS)
        low, high = self.window(record)
        if due is None:  # a done one, due a few days after it was logged
            day = self.day_between(low, high)
            due = min(day + timedelta(days=self.rng.randint(2, 10)), self.today - timedelta(days=1))
        else:
            day = self.day_between(max(low, due - timedelta(days=14)), min(high, due - timedelta(days=1)))
        self.add_activity(record, kind, text, day, due, done)

    def finish_activities(self) -> None:
        """Number the activities in the order they happened."""
        self.out.activities.sort(key=lambda a: a["occurred_at"])
        for number, activity in enumerate(self.out.activities, start=1):
            activity["id"] = number

    # People ------------------------------------------------------------------

    @staticmethod
    def email(name: str, domain: str) -> str:
        first, *rest = name.lower().split()
        last = "".join(ch for ch in rest[-1] if ch.isalpha()) if rest else ""
        return f"{first}.{last}@{domain}" if last else f"{first}@{domain}"

    def phone(self) -> str | None:
        if self.rng.random() < 0.12:
            return None
        return f"+1 ({self.rng.choice((212, 312, 415, 617, 646, 718))}) 555-01{self.rng.randint(0, 99):02d}"


# The sample set ---------------------------------------------------------------------


def build_sample(today: date) -> Dataset:
    b = Builder(today, SEED)
    rng = b.rng
    out = b.out
    first_this_month = month_start(today)
    last_30 = rules.closed_window_start(today)

    # Organizations. Nine will be customers (won deals), nine have other
    # deals, and two have none yet.
    for number, (name, industry, website, notes) in enumerate(data.ORGANIZATIONS, start=1):
        created = b.stamp(today - timedelta(days=rng.randint(560, 600)))
        out.organizations.append(
            {
                "id": number,
                "name": name,
                "website": website,
                "industry": industry,
                "notes": notes,
                "created_at": created,
                "updated_at": created,
            }
        )
    org_ids = [o["id"] for o in out.organizations]
    rng.shuffle(org_ids)
    customer_orgs, other_orgs = org_ids[:9], org_ids[9:18]
    deal_orgs = customer_orgs + other_orgs

    # Won deals: 3 in the last 30 days, this month's between 40% and 80% of the target.
    plans: list[dict] = []
    this_month_days = [first_this_month + timedelta(days=n) for n in range(today.day - 1)] or [today]
    previous_days = [last_30 + timedelta(days=n) for n in range((first_this_month - last_30).days)]
    recent_won = [rng.choice(this_month_days), rng.choice(this_month_days), rng.choice(previous_days or this_month_days)]
    in_this_month = [d for d in recent_won if d >= first_this_month]
    month_total = round(SAMPLE_TARGET * rng.uniform(0.5, 0.72) / 500) * 500
    shares = [rng.uniform(0.7, 1.3) for _ in in_this_month]
    values = [round(month_total * s / sum(shares) / 500) * 500 for s in shares]
    values[-1] = month_total - sum(values[:-1])
    for day in recent_won:
        value = values.pop(0) if day >= first_this_month else b.money(10_000, 55_000)
        plans.append({"stage": "won", "close_date": day, "value": value})

    # 13 older won deals, in a pattern of months that beat and miss the target.
    # (months back, number of deals, beats the target)
    pattern = [(2, 1, True), (3, 0, False), (4, 2, True), (5, 1, False), (6, 2, True),
               (7, 1, False), (8, 1, True), (9, 2, False), (10, 2, True), (11, 1, False)]
    old_limit = today - timedelta(days=rules.BOARD_CLOSED_WINDOW_DAYS + 1)
    for back, count, beats in pattern:
        start = month_start(today, back)
        end = min(month_end(start), old_limit)
        if count == 1:
            amounts = [b.money(64_000, 140_000) if beats else b.money(12_000, 52_000)]
        elif count == 2:
            total = b.money(68_000, 115_000) if beats else b.money(16_000, 52_000)
            first = round(total * rng.uniform(0.35, 0.65) / 500) * 500
            amounts = [first, total - first]
        else:
            amounts = []
        for amount in amounts:
            plans.append({"stage": "won", "close_date": b.day_between(start, end), "value": amount})

    # Lost deals: 2 in the last 30 days, 6 earlier, lost at different stages.
    reaches = ["new", "qualified", "proposal", "negotiation", "qualified", "proposal", "negotiation", "new"]
    rng.shuffle(reaches)
    for n, reach in enumerate(reaches):
        if n < 2:
            day = b.day_between(today - timedelta(days=25), today - timedelta(days=1))
        else:
            start = month_start(today, rng.randint(2, 11))
            day = b.day_between(start, min(month_end(start), old_limit))
        plans.append({"stage": "lost", "close_date": day, "value": b.money(8_000, 120_000), "reach": reach})

    # Open deals: 5 New, 6 Qualified, 5 Proposal, 5 Negotiation; one late in each stage.
    bands = {"new": (8_000, 70_000), "qualified": (10_000, 80_000),
             "proposal": (15_000, 100_000), "negotiation": (20_000, 150_000)}
    for stage, count in (("new", 5), ("qualified", 6), ("proposal", 5), ("negotiation", 5)):
        for n in range(count):
            if n == 0:
                day = today - timedelta(days=rng.randint(1, 20))
            else:
                day = today + timedelta(days=rng.randint(3, 120))
            plans.append({"stage": stage, "close_date": day, "value": b.money(*bands[stage])})

    # Contacts: 3 at each customer organization, 27 more at the others, 6 with none.
    first_names = data.FIRST_NAMES[:]
    last_names = data.LAST_NAMES[:]
    rng.shuffle(first_names)
    rng.shuffle(last_names)
    names = [f"{f} {l}" for f, l in zip(first_names, last_names, strict=True)]
    other_counts = [3] * 5 + [2] * 6
    rng.shuffle(other_counts)
    seats: list[int | None] = []
    for org in customer_orgs:
        seats += [org] * 3
    for org, count in zip(other_orgs + org_ids[18:], other_counts, strict=True):
        seats += [org] * count
    seats += [None] * 6
    websites = {o["id"]: o["website"] for o in out.organizations}
    for number, (name, org) in enumerate(zip(names, seats, strict=True), start=1):
        created = b.stamp(today - timedelta(days=rng.randint(500, 555)))
        out.contacts.append(
            {
                "id": number,
                "name": name,
                "email": b.email(name, websites[org] if org else "inbox.example"),
                "phone": b.phone(),
                "job_title": rng.choice(data.JOB_TITLES),
                "organization_id": org,
                "status": "lead",
                "created_at": created,
                "updated_at": created,
            }
        )

    # Statuses: 20 customers at organizations with won deals, 16 qualified, 24 leads.
    at_customer_orgs = [c for c in out.contacts if c["organization_id"] in customer_orgs]
    for contact in rng.sample(at_customer_orgs, 20):
        contact["status"] = "customer"
    at_orgs_still_leads = [c for c in out.contacts if c["organization_id"] and c["status"] == "lead"]
    for contact in rng.sample(at_orgs_still_leads, 15):
        contact["status"] = "qualified"
    rng.choice([c for c in out.contacts if c["organization_id"] is None])["status"] = "qualified"

    # Each deal at an organization, with a main contact there most of the time.
    contacts_at: dict[int, list[int]] = defaultdict(list)
    for contact in out.contacts:
        if contact["organization_id"]:
            contacts_at[contact["organization_id"]].append(contact["id"])
    won_plans = [p for p in plans if p["stage"] == "won"]
    other_plans = [p for p in plans if p["stage"] != "won"]
    rng.shuffle(other_plans)
    assigned = [(p, customer_orgs[n % len(customer_orgs)]) for n, p in enumerate(won_plans)]
    assigned += [(p, deal_orgs[n % len(deal_orgs)]) for n, p in enumerate(other_plans)]
    rng.shuffle(assigned)
    for plan, org in assigned:
        contact = rng.choice(contacts_at[org]) if rng.random() < 0.9 else None
        b.add_deal(plan, org, contact)
    b.set_positions()

    # Activities: 4 follow-ups overdue, 3 due today, 6 in the next two weeks,
    # 15 done, and the rest plain notes, calls and emails over the past year.
    open_deals = [("deal", d) for d in out.deals if rules.is_open(d["stage"])]
    all_deals = [("deal", d) for d in out.deals]
    people = [("contact", c) for c in out.contacts]

    def live_record():
        return rng.choice(open_deals) if rng.random() < 0.6 else rng.choice(people)

    for days in rng.sample(range(1, 11), 4):
        b.follow_up(live_record(), today - timedelta(days=days), done=False)
    for _ in range(3):
        b.follow_up(live_record(), today, done=False)
    for days in rng.sample(range(1, 15), 6):
        b.follow_up(live_record(), today + timedelta(days=days), done=False)
    for _ in range(15):
        b.follow_up(rng.choice(all_deals + people), None, done=True)
    while len(out.activities) < 150:
        b.plain_activity(rng.choice(all_deals) if rng.random() < 0.5 else rng.choice(people))
    b.finish_activities()

    out.monthly_target = SAMPLE_TARGET
    return out


def check_sample(ds: Dataset, today: date) -> list[str]:
    """Every rule of SMP-3 that the data breaks. Empty when it's right."""
    problems: list[str] = []

    def expect(ok: bool, what: str) -> None:
        if not ok:
            problems.append(what)

    first_month = month_start(today, 11)
    first_this_month = month_start(today)
    last_30 = rules.closed_window_start(today)
    target = ds.monthly_target

    expect(target == SAMPLE_TARGET, "the target is $60,000")
    expect(len(ds.organizations) == 20, "20 organizations")
    expect(len({o["industry"] for o in ds.organizations}) >= 8, "at least 8 industries")
    expect(all(o["website"] and o["website"].endswith(".example") for o in ds.organizations), "every website .example")
    expect(any(o["notes"] for o in ds.organizations), "some organizations have notes")

    statuses = Counter(c["status"] for c in ds.contacts)
    expect(len(ds.contacts) == 60, "60 contacts")
    expect(statuses == Counter(lead=24, qualified=16, customer=20), f"24 leads, 16 qualified, 20 customers: {statuses}")
    expect(sum(c["organization_id"] is None for c in ds.contacts) == 6, "6 contacts with no organization")
    expect(all(c["email"].endswith(".example") for c in ds.contacts if c["email"]), "every email .example")
    won_orgs = {d["organization_id"] for d in ds.deals if d["stage"] == "won"}
    expect(all(c["organization_id"] in won_orgs for c in ds.contacts if c["status"] == "customer"),
           "customers are at organizations with won deals")

    expect(len(ds.deals) == 45, "45 deals")
    expect(all(5_000 <= d["value"] <= 150_000 for d in ds.deals), "deal values from $5,000 to $150,000")
    contact_org = {c["id"]: c["organization_id"] for c in ds.contacts}
    expect(all(d["contact_id"] is None or contact_org[d["contact_id"]] == d["organization_id"] for d in ds.deals),
           "every main contact is at the deal's organization")
    expect(all(d["probability"] == rules.usual_probability(d["stage"]) for d in ds.deals), "usual probabilities")

    won = [d for d in ds.deals if d["stage"] == "won"]
    lost = [d for d in ds.deals if d["stage"] == "lost"]
    open_ = [d for d in ds.deals if rules.is_open(d["stage"])]
    expect(len(won) == 16, "16 won")
    expect(all(first_month <= d["close_date"] <= today for d in won), "won over the past 12 months")
    expect(sum(d["close_date"] >= last_30 for d in won) == 3, "3 won in the last 30 days")
    this_month = sum(d["value"] for d in won if d["close_date"] >= first_this_month)
    expect(0.4 * target <= this_month <= 0.8 * target, f"this month's revenue at 40% to 80% of the target: {this_month}")
    by_month = Counter()
    for d in won:
        by_month[month_start(d["close_date"])] += d["value"]
    months = months_of_dashboard(today)
    expect(sum(1 for m in months if by_month[m] > 0) >= 7, "a won deal in most months")
    past = months[:-1]
    expect(sum(by_month[m] >= target for m in past) >= 4, "at least 4 months beat the target")
    expect(sum(by_month[m] < target for m in past) >= 4, "at least 4 months miss the target")

    expect(len(lost) == 8, "8 lost")
    expect(all(first_month <= d["close_date"] <= today for d in lost), "lost over the past 12 months")
    expect(sum(d["close_date"] >= last_30 for d in lost) == 2, "2 lost in the last 30 days")

    stages = Counter(d["stage"] for d in open_)
    expect(stages == Counter(new=5, qualified=6, proposal=5, negotiation=5), f"21 open at 5, 6, 5, 5: {stages}")
    late = [d for d in open_ if rules.is_late(d["stage"], d["close_date"], today)]
    expect(len(late) == 4, "4 late deals")
    expect(all(today <= d["close_date"] <= today + timedelta(days=123) for d in open_ if d not in late),
           "the rest close over the next 4 months")

    history: dict[int, list[dict]] = defaultdict(list)
    for change in sorted(ds.stage_changes, key=lambda c: c["changed_at"]):
        history[change["deal_id"]].append(change)
    reaches = set()
    for d in ds.deals:
        changes = history[d["id"]]
        chain_ok = all(a["to_stage"] == b["from_stage"] for a, b in zip(changes, changes[1:]))
        end_ok = (changes[-1]["to_stage"] == d["stage"]) if changes else d["stage"] == "new"
        start_ok = (changes[0]["from_stage"] == "new") if changes else True
        expect(chain_ok and end_ok and start_ok, f"deal {d['id']} has a consistent stage history")
        expect(all(c["changed_at"] >= d["created_at"] for c in changes), f"deal {d['id']} moved after it was created")
        if d["stage"] == "lost":
            reaches.add(rules.funnel_reach("lost", [(c["from_stage"], c["to_stage"]) for c in changes]))
    expect(len(reaches) >= 3, "lost deals were lost at different stages")

    acts = ds.activities
    pending = [a for a in acts if a["follow_up_date"] and not a["follow_up_done"]]
    groups = Counter(rules.follow_up_group(a["follow_up_date"], today) for a in pending)
    expect(len(acts) == 150, "150 activities")
    expect(groups["overdue"] == 4, "4 follow-ups overdue")
    expect(groups["today"] == 3, "3 follow-ups due today")
    expect(groups["upcoming"] == 6, "6 follow-ups upcoming")
    expect(all(a["follow_up_date"] <= today + timedelta(days=14) for a in pending), "upcoming ones in the next two weeks")
    expect(sum(a["follow_up_done"] for a in acts) == 15, "15 follow-ups done")
    expect(all(a["occurred_at"].astimezone().date() < today for a in acts), "no activity dated today or later")
    expect(all(a["occurred_at"].astimezone().date() >= today - timedelta(days=366) for a in acts),
           "activities over the past 12 months")
    expect(all((a["contact_id"] is None) != (a["deal_id"] is None) for a in acts), "each on a contact or a deal")
    return problems


# The large set ------------------------------------------------------------------------

LARGE_COUNTS = {"organizations": 300, "contacts": 1500, "deals": 2000, "activities": 6000}


def build_large(today: date) -> Dataset:
    """SMP-5: the same shape at 300 organizations, 1,500 contacts, 2,000 deals
    and 6,000 activities."""
    b = Builder(today, SEED + 1)
    rng = b.rng
    out = b.out

    names = [(f"{p} {s}", industry) for p in data.LARGE_ORG_PREFIXES for s, industry in data.LARGE_ORG_SUFFIXES]
    for number, (name, industry) in enumerate(rng.sample(names, LARGE_COUNTS["organizations"]), start=1):
        created = b.stamp(today - timedelta(days=rng.randint(560, 700)))
        slug = "".join(ch for ch in name.lower() if ch.isalpha())
        out.organizations.append(
            {"id": number, "name": name, "website": f"{slug}.example", "industry": industry,
             "notes": rng.choice(data.ACTIVITY_TEXTS["note"]) if rng.random() < 0.3 else None,
             "created_at": created, "updated_at": created}
        )

    people = [f"{f} {l}" for f in data.FIRST_NAMES for l in data.LAST_NAMES]
    for number, name in enumerate(rng.sample(people, LARGE_COUNTS["contacts"]), start=1):
        org = rng.randint(1, LARGE_COUNTS["organizations"]) if rng.random() < 0.95 else None
        created = b.stamp(today - timedelta(days=rng.randint(500, 560)))
        domain = out.organizations[org - 1]["website"] if org else "inbox.example"
        out.contacts.append(
            {"id": number, "name": name, "email": b.email(name, domain), "phone": b.phone(),
             "job_title": rng.choice(data.JOB_TITLES), "organization_id": org,
             "status": rng.choices(rules.STATUSES, weights=(40, 27, 33))[0],
             "created_at": created, "updated_at": created}
        )

    contacts_at: dict[int, list[int]] = defaultdict(list)
    for contact in out.contacts:
        if contact["organization_id"]:
            contacts_at[contact["organization_id"]].append(contact["id"])
    stage_counts = {"new": 235, "qualified": 235, "proposal": 235, "negotiation": 235, "won": 700, "lost": 360}
    plans: list[dict] = []
    for stage, count in stage_counts.items():
        for _ in range(count):
            if stage in rules.CLOSED_STAGES:
                close = today - timedelta(days=rng.randint(0, 360))
            elif rng.random() < 0.1:
                close = today - timedelta(days=rng.randint(1, 30))
            else:
                close = today + timedelta(days=rng.randint(0, 120))
            plan = {"stage": stage, "close_date": close, "value": b.money(5_000, 150_000)}
            if stage == "lost":
                plan["reach"] = rng.choice(rules.OPEN_STAGES)
            plans.append(plan)
    rng.shuffle(plans)
    for plan in plans:
        org = rng.randint(1, LARGE_COUNTS["organizations"])
        choices = contacts_at.get(org)
        b.add_deal(plan, org, rng.choice(choices) if choices and rng.random() < 0.9 else None)
    b.set_positions()

    all_deals = [("deal", d) for d in out.deals]
    everyone = [("contact", c) for c in out.contacts]
    while len(out.activities) < LARGE_COUNTS["activities"]:
        record = rng.choice(all_deals) if rng.random() < 0.5 else rng.choice(everyone)
        roll = rng.random()
        if roll < 0.04:
            b.follow_up(record, today + timedelta(days=rng.randint(-20, 20)), done=False)
        elif roll < 0.1:
            b.follow_up(record, None, done=True)
        else:
            b.plain_activity(record)
    b.finish_activities()
    return out


def check_large(ds: Dataset, _today: date) -> list[str]:
    counts = {
        "organizations": len(ds.organizations),
        "contacts": len(ds.contacts),
        "deals": len(ds.deals),
        "activities": len(ds.activities),
    }
    return [] if counts == LARGE_COUNTS else [f"the large set's counts: {counts}"]


# Loading ---------------------------------------------------------------------------


def count_rows(conn) -> dict[str, int]:
    return {
        table.name: conn.execute(select(func.count()).select_from(table)).scalar_one()
        for table in (organizations, contacts, deals, activities, stage_changes)
    }


def reset(engine: Engine, size: str = "sample", today: date | None = None) -> dict[str, int]:
    """Replace all the data with the sample set or the large set, in one transaction."""
    today = today or clock.today()
    if size == "sample":
        ds = build_sample(today)
        problems = check_sample(ds, today)
    elif size == "large":
        ds = build_large(today)
        problems = check_large(ds, today)
    else:
        raise ValueError(f"Unknown data set: {size}")
    if problems:
        raise SeedError("The generated data is wrong: " + "; ".join(problems))

    with transaction(engine) as conn:
        metadata.drop_all(conn)
        metadata.create_all(conn)
        for table, rows in (
            (organizations, ds.organizations),
            (contacts, ds.contacts),
            (deals, ds.deals),
            (stage_changes, ds.stage_changes),
            (activities, ds.activities),
        ):
            if rows:
                conn.execute(insert(table), rows)
        conn.execute(insert(settings).values(id=1, monthly_target=ds.monthly_target))
        counts = count_rows(conn)
        expected = {
            "organizations": len(ds.organizations),
            "contacts": len(ds.contacts),
            "deals": len(ds.deals),
            "activities": len(ds.activities),
            "stage_changes": len(ds.stage_changes),
        }
        if counts != expected:
            raise SeedError(f"Loaded {counts}, expected {expected}.")
    return counts


def prepare(engine: Engine, *, load_sample_if_new: bool = True) -> None:
    """At startup: create the tables, and load the sample data when the database is
    new (SMP-1). A database is new until it has its settings row, which loading
    the data creates, so deleting every record never brings the sample data back."""
    with transaction(engine) as conn:
        metadata.create_all(conn)
        is_new = not settings_service.has_row(conn)
        if is_new and not load_sample_if_new:
            settings_service.ensure_row(conn)
    if is_new and load_sample_if_new:
        reset(engine, "sample")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="npm run seed", description="Reset Accountable's data to the sample data.")
    parser.add_argument("--large", action="store_true", help="load the large generated set instead")
    args = parser.parse_args(argv)

    from backend.config import get_settings
    from backend.db import make_engine

    path = get_settings().db_path
    engine = make_engine(path)
    size = "large" if args.large else "sample"
    try:
        counts = reset(engine, size)
    finally:
        engine.dispose()
    what = "the large data set" if args.large else "the sample data"
    print(
        f"Loaded {what} into {path}: {counts['organizations']:,} organizations, {counts['contacts']:,} contacts, "
        f"{counts['deals']:,} deals and {counts['activities']:,} activities. Refresh the browser to see it."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
