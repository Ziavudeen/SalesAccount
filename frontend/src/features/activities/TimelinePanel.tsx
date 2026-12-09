import { useState } from "react";
import { toast } from "sonner";
import { useTimeline, useUpdateActivity, type TimelineOf } from "@/api/activities";
import { failureMessage } from "@/api/client";
import type { ActivityEntry } from "@/api/types";
import { ActivityComposer } from "@/components/ActivityComposer";
import { EmptyState } from "@/components/EmptyState";
import { Panel, PanelHeader } from "@/components/Panel";
import { Timeline } from "@/components/Timeline";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ActivityForm } from "./ActivityForm";
import { DeleteActivityDialog } from "./DeleteActivityDialog";

/** A contact's or deal's timeline, with the form to log an activity at its top (spec 2.8). */
export function TimelinePanel({ on }: { on: TimelineOf }) {
  const timeline = useTimeline(on);
  const update = useUpdateActivity();
  const [editing, setEditing] = useState<ActivityEntry | null>(null);
  const [deleting, setDeleting] = useState<ActivityEntry | null>(null);

  function changeDone(activity: ActivityEntry, done: boolean) {
    update.mutate(
      { id: activity.id, changes: { follow_up_done: done } },
      { onError: (error) => toast.error(failureMessage(error, "save the follow-up")) },
    );
  }

  return (
    <Panel aria-labelledby="timeline-title">
      <PanelHeader
        id="timeline-title"
        title="Timeline"
        sub={on.kind === "contact" ? "Activity with this contact and on the deals where they're the main contact" : "Activity and stage changes on this deal"}
      />
      <ActivityComposer key={`${on.kind}-${on.id}`} on={on} />
      <div className="mt-6">
        {timeline.isPending ? (
          <div role="status" aria-label="Loading" className="flex flex-col gap-4">
            {[0, 1, 2].map((row) => (
              <div key={row} className="grid grid-cols-[30px_minmax(0,1fr)] gap-3">
                <Skeleton className="size-[30px] rounded-[9px]" />
                <div className="flex flex-col gap-2">
                  <Skeleton className="h-4 w-4/5" />
                  <Skeleton className="h-3 w-1/3" />
                </div>
              </div>
            ))}
          </div>
        ) : timeline.isError ? (
          <div role="alert" className="flex flex-col items-start gap-3">
            <p className="text-[14px]">Couldn't load the timeline. Check that Accountable is still running, then try again.</p>
            <Button variant="quiet" size="sm" onClick={() => void timeline.refetch()}>
              Try again
            </Button>
          </div>
        ) : timeline.data.length === 0 ? (
          <EmptyState className="py-6" message="Nothing logged yet." />
        ) : (
          <Timeline
            entries={timeline.data}
            showDeals={on.kind === "contact"}
            onEdit={setEditing}
            onDelete={setDeleting}
            onDoneChange={changeDone}
          />
        )}
      </div>
      <ActivityForm activity={editing} onClose={() => setEditing(null)} />
      <DeleteActivityDialog activity={deleting} onClose={() => setDeleting(null)} />
    </Panel>
  );
}
