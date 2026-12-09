import { Pencil, Trash2 } from "lucide-react";
import { useId, type ReactNode } from "react";
import { Link } from "react-router";
import type { ActivityEntry, StageChangeEntry, TimelineEntry } from "@/api/types";
import { dayHeading, dueLabel, followUpGroup, localDay, todayDay, type Day } from "@/lib/dates";
import { clockTime, shortDate } from "@/lib/format";
import { ACTIVITY_NAMES, STAGE_NAMES } from "@/lib/stages";
import { cn } from "@/lib/utils";
import { ActivityChip } from "./ActivityChip";
import { refLink } from "./links";
import { Button } from "./ui/button";
import { Checkbox } from "./ui/checkbox";
import { Tip } from "./ui/tooltip";

type Props = {
  entries: TimelineEntry[];
  /** On a contact's timeline, entries from a deal name it (ACT-6). */
  showDeals: boolean;
  onEdit: (activity: ActivityEntry) => void;
  onDelete: (activity: ActivityEntry) => void;
  onDoneChange: (activity: ActivityEntry, done: boolean) => void;
  today?: Day;
};

type DayGroup = { day: Day; entries: TimelineEntry[] };

/** The entries come newest first (ACT-7); each local day gets a heading. */
function byDay(entries: TimelineEntry[]): DayGroup[] {
  const groups: DayGroup[] = [];
  for (const entry of entries) {
    const day = localDay(entry.occurred_at);
    const last = groups.at(-1);
    if (last?.day === day) last.entries.push(entry);
    else groups.push({ day, entries: [entry] });
  }
  return groups;
}

/** A contact's or deal's activities and stage changes, under day headings (spec 2.8). */
export function Timeline({ entries, showDeals, onEdit, onDelete, onDoneChange, today = todayDay() }: Props) {
  const id = useId();
  return (
    <div className="flex flex-col gap-5">
      {byDay(entries).map((group) => (
        <section key={group.day} aria-labelledby={`${id}-${group.day}`}>
          <h3 id={`${id}-${group.day}`} className="mb-1 text-[13px] leading-5 font-semibold text-ink-muted">
            {dayHeading(group.day, today)}
          </h3>
          <ol>
            {group.entries.map((entry) =>
              entry.kind === "activity" ? (
                <ActivityItem
                  key={`activity-${entry.id}`}
                  activity={entry}
                  showDeal={showDeals}
                  today={today}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  onDoneChange={onDoneChange}
                />
              ) : (
                <StageChangeItem key={`stage-${entry.id}`} change={entry} showDeal={showDeals} />
              ),
            )}
          </ol>
        </section>
      ))}
    </div>
  );
}

function DealLink({ deal }: { deal: { id: number; name: string } }) {
  return (
    <Link to={`/deals/${deal.id}`} className={refLink}>
      {deal.name}
    </Link>
  );
}

function Meta({ children }: { children: ReactNode }) {
  return <p className="mt-0.5 flex min-w-0 flex-wrap items-baseline gap-x-1.5 text-[13px] leading-5 text-ink-muted">{children}</p>;
}

const Dot = () => <span aria-hidden="true">·</span>;

function ActivityItem({
  activity,
  showDeal,
  today,
  onEdit,
  onDelete,
  onDoneChange,
}: {
  activity: ActivityEntry;
  showDeal: boolean;
  today: Day;
  onEdit: (activity: ActivityEntry) => void;
  onDelete: (activity: ActivityEntry) => void;
  onDoneChange: (activity: ActivityEntry, done: boolean) => void;
}) {
  const name = ACTIVITY_NAMES[activity.type];
  return (
    <li className="group grid grid-cols-[30px_minmax(0,1fr)_auto] gap-3 py-2.5">
      <ActivityChip type={activity.type} />
      <div className="min-w-0">
        <p className="text-[14px] leading-5 break-words whitespace-pre-wrap">{activity.description}</p>
        <Meta>
          <span>{name}</span>
          <Dot />
          <time dateTime={activity.occurred_at}>
            {clockTime(activity.occurred_at)}
          </time>
          {showDeal && activity.deal && (
            <>
              <Dot />
              <DealLink deal={activity.deal} />
            </>
          )}
        </Meta>
        {activity.follow_up_date && (
          <FollowUp activity={activity} day={activity.follow_up_date} today={today} onDoneChange={onDoneChange} />
        )}
      </div>
      {/* Edit and Delete show on hover and on keyboard focus (spec 2.8), and always on touch screens. */}
      <div className="flex items-start gap-0.5 opacity-0 transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100">
        <Tip label="Edit">
          <Button variant="ghost" size="icon" aria-label={`Edit this ${activity.type}`} onClick={() => onEdit(activity)}>
            <Pencil size={15} aria-hidden="true" />
          </Button>
        </Tip>
        <Tip label="Delete">
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Delete this ${activity.type}`}
            onClick={() => onDelete(activity)}
            className="hover:text-raspberry-strong"
          >
            <Trash2 size={15} aria-hidden="true" />
          </Button>
        </Tip>
      </div>
    </li>
  );
}

/** The follow-up date with its Done box (ACT-3, ACT-4). */
function FollowUp({
  activity,
  day,
  today,
  onDoneChange,
}: {
  activity: ActivityEntry;
  day: Day;
  today: Day;
  onDoneChange: (activity: ActivityEntry, done: boolean) => void;
}) {
  const id = `follow-up-done-${activity.id}`;
  const group = followUpGroup(day, today);
  const done = activity.follow_up_done;
  const label = done
    ? `Follow-up on ${shortDate(day, today)}`
    : group === "overdue"
      ? `Follow-up ${dueLabel(day, today)}`
      : group === "today"
        ? "Follow-up due today"
        : `Follow-up on ${dueLabel(day, today)}`;
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
      <span
        className={cn(
          "text-[13px] leading-5 font-medium",
          done || group === "upcoming"
            ? "text-ink-muted"
            : group === "overdue"
              ? "font-semibold text-raspberry-strong"
              : "font-semibold text-marigold-strong",
        )}
      >
        {label}
      </span>
      <span className="flex items-center gap-2">
        <Checkbox id={id} checked={done} onCheckedChange={(checked) => onDoneChange(activity, checked === true)} />
        <label htmlFor={id} className="cursor-pointer text-[13px] leading-5 text-ink-muted select-none">
          Done
        </label>
      </span>
    </div>
  );
}

/** "Moved from Proposal to Negotiation", quieter, with no controls (ACT-8). */
function StageChangeItem({ change, showDeal }: { change: StageChangeEntry; showDeal: boolean }) {
  return (
    <li className="grid grid-cols-[30px_minmax(0,1fr)] gap-3 py-2.5">
      <ActivityChip type="stage" />
      <div className="min-w-0">
        <p className="text-[14px] leading-5 text-ink-muted">
          Moved from {STAGE_NAMES[change.from_stage]} to {STAGE_NAMES[change.to_stage]}
        </p>
        <Meta>
          <span>Stage change</span>
          <Dot />
          <time dateTime={change.occurred_at}>
            {clockTime(change.occurred_at)}
          </time>
          {showDeal && (
            <>
              <Dot />
              <DealLink deal={change.deal} />
            </>
          )}
        </Meta>
      </div>
    </li>
  );
}
