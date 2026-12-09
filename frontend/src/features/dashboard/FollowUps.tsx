import { useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { useUpdateActivity } from "@/api/activities";
import { failureMessage } from "@/api/client";
import type { ActivityEntry, FollowUps as FollowUpGroups } from "@/api/types";
import { ActivityChip } from "@/components/ActivityChip";
import { refLink } from "@/components/links";
import { Panel, PanelHeader } from "@/components/Panel";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { dueLabel, type Day, type FollowUpGroup } from "@/lib/dates";
import { cn } from "@/lib/utils";

/** Each group shows this many until "Show all" is clicked, so a long list doesn't slow the dashboard (PERF-1). */
export const FIRST_FOLLOW_UPS = 10;

const GROUPS: { key: FollowUpGroup; title: string; none: string; count: string; due: string }[] = [
  { key: "overdue", title: "Overdue", none: "Nothing overdue.", count: "bg-raspberry-strong text-white", due: "font-semibold text-raspberry-strong" },
  { key: "today", title: "Due today", none: "Nothing due today.", count: "bg-marigold-tint text-marigold-strong", due: "font-semibold text-marigold-strong" },
  { key: "upcoming", title: "Upcoming", none: "Nothing coming up.", count: "bg-page text-ink-muted", due: "text-ink-muted" },
];

/** The contact or deal a follow-up is on, linked, with its organization. */
export function RecordLine({ entry }: { entry: Pick<ActivityEntry, "contact" | "deal" | "organization"> }) {
  const record = entry.deal ? { path: `/deals/${entry.deal.id}`, name: entry.deal.name } : entry.contact && { path: `/contacts/${entry.contact.id}`, name: entry.contact.name };
  return (
    <>
      {record && (
        <Link to={record.path} className={refLink}>
          {record.name}
        </Link>
      )}
      {record && entry.organization && ", "}
      {entry.organization?.name}
    </>
  );
}

/**
 * Follow-ups (DSH-7) in three groups, each with its count. Ticking one marks
 * it done; the message after it has Undo (ACT-4).
 */
export function FollowUps({ groups, today }: { groups: FollowUpGroups; today: Day }) {
  const update = useUpdateActivity();
  const [showingAll, setShowingAll] = useState<ReadonlySet<FollowUpGroup>>(new Set());

  function markDone(entry: ActivityEntry) {
    update
      .mutateAsync({ id: entry.id, changes: { follow_up_done: true } })
      .then(() =>
        toast.success("Follow-up marked done.", {
          action: {
            label: "Undo",
            onClick: () =>
              update
                .mutateAsync({ id: entry.id, changes: { follow_up_done: false } })
                .catch((error: unknown) => toast.error(failureMessage(error, "bring the follow-up back"))),
          },
        }),
      )
      .catch((error: unknown) => toast.error(failureMessage(error, "save the follow-up")));
  }

  return (
    <Panel aria-labelledby="follow-ups" className="col-span-7">
      <PanelHeader id="follow-ups" title="Follow-ups" sub="Tick one when it's done" />
      {GROUPS.map((group, index) => {
        const entries = groups[group.key];
        const all = showingAll.has(group.key);
        const shown = all ? entries : entries.slice(0, FIRST_FOLLOW_UPS);
        const headingId = `follow-ups-${group.key}`;
        return (
          <section key={group.key} aria-labelledby={headingId} className={index > 0 ? "mt-[18px]" : undefined}>
            <h3 id={headingId} className="mb-1.5 flex items-center gap-2 text-[13px] font-semibold text-ink-muted">
              {group.title}{" "}
              <span className={cn("num inline-grid h-[22px] min-w-[22px] place-items-center rounded-full px-[7px] text-[12px] font-semibold", group.count)}>
                {entries.length}
              </span>
            </h3>
            {entries.length === 0 ? (
              <p className="py-2 text-[13px] text-ink-muted">{group.none}</p>
            ) : (
              <ul>
                {shown.map((entry) => (
                  <li key={entry.id} className="grid grid-cols-[20px_30px_minmax(0,1fr)_auto] items-center gap-3 py-2">
                    <Checkbox checked={false} aria-label="Mark done" aria-describedby={`follow-up-${entry.id}`} onCheckedChange={() => markDone(entry)} />
                    <ActivityChip type={entry.type} />
                    <div className="min-w-0">
                      <p id={`follow-up-${entry.id}`} className="truncate font-medium" title={entry.description}>
                        {entry.description}
                      </p>
                      <p className="truncate text-[13px] text-ink-muted">
                        <RecordLine entry={entry} />
                      </p>
                    </div>
                    <span className={cn("text-[13px] font-medium whitespace-nowrap", group.due)}>{entry.follow_up_date && dueLabel(entry.follow_up_date, today)}</span>
                  </li>
                ))}
              </ul>
            )}
            {entries.length > FIRST_FOLLOW_UPS && (
              <Button
                variant="link"
                size="sm"
                className="mt-1"
                onClick={() =>
                  setShowingAll((before) => {
                    const next = new Set(before);
                    if (all) next.delete(group.key);
                    else next.add(group.key);
                    return next;
                  })
                }
              >
                {all ? "Show fewer" : `Show all ${entries.length}`}
              </Button>
            )}
          </section>
        );
      })}
    </Panel>
  );
}
