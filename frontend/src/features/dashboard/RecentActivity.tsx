import { Link } from "react-router";
import type { TimelineEntry } from "@/api/types";
import { ActivityChip } from "@/components/ActivityChip";
import { EmptyState } from "@/components/EmptyState";
import { Panel, PanelHeader } from "@/components/Panel";
import { relativeTime } from "@/lib/format";
import { STAGE_NAMES } from "@/lib/stages";
import { RecordLine } from "./FollowUps";

/** Recent activity (DSH-6): the last 10 entries across every record, each linked to its contact or deal. */
export function RecentActivity({ entries }: { entries: TimelineEntry[] }) {
  const now = new Date();
  return (
    <Panel aria-labelledby="recent-activity" className="col-span-5">
      <PanelHeader id="recent-activity" title="Recent activity" sub="Across every contact and deal" />
      {entries.length === 0 ? (
        <EmptyState className="py-6" message="Nothing logged yet." />
      ) : (
        <ol>
          {entries.map((entry) => (
            <li key={`${entry.kind}-${entry.id}`} className="grid grid-cols-[30px_minmax(0,1fr)] gap-3 py-2">
              <ActivityChip type={entry.kind === "activity" ? entry.type : "stage"} />
              <div className="min-w-0">
                {entry.kind === "activity" ? (
                  <p className="line-clamp-2 leading-5 break-words">{entry.description}</p>
                ) : (
                  // The deal's name in the sentence's weight, as in the mockup, linked.
                  <p className="leading-5">
                    <Link to={`/deals/${entry.deal.id}`} className="underline-offset-2 hover:text-cerulean-strong hover:underline">
                      {entry.deal.name}
                    </Link>{" "}
                    moved from {STAGE_NAMES[entry.from_stage]} to {STAGE_NAMES[entry.to_stage]}
                  </p>
                )}
                <p className="mt-px text-[13px] text-ink-muted">
                  {entry.kind === "activity" ? <RecordLine entry={entry} /> : entry.organization?.name}
                  <time dateTime={entry.occurred_at} className="ml-2">
                    {relativeTime(entry.occurred_at, now)}
                  </time>
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}
