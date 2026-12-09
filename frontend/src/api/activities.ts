import { useMutation, useQuery, useQueryClient, type Query, type QueryClient } from "@tanstack/react-query";
import { api } from "./client";
import { keys } from "./keys";
import { refreshAfterChange } from "./refresh";
import type { ActivityEntry, ActivityInput, ActivityPatch, Dashboard, TimelineEntry } from "./types";

/** The record a timeline belongs to, and an activity is logged on. */
export type TimelineOf = { kind: "contact" | "deal"; id: number };

function timelineKey(of: TimelineOf) {
  return of.kind === "contact" ? keys.contactTimeline(of.id) : keys.dealTimeline(of.id);
}

/** A contact's timeline (ACT-6) or a deal's (ACT-5), newest first (ACT-7). */
export function useTimeline(of: TimelineOf) {
  return useQuery({
    queryKey: timelineKey(of),
    queryFn: () => api.get<TimelineEntry[]>(`/${of.kind === "contact" ? "contacts" : "deals"}/${of.id}/timeline`),
  });
}

const isTimeline = (query: Query) => query.queryKey[1] === "timeline";

/** Changes an activity in every cached timeline, so each shows the change at once. */
function editCachedTimelines(queryClient: QueryClient, edit: (entries: TimelineEntry[]) => TimelineEntry[]) {
  queryClient.setQueriesData<TimelineEntry[]>({ predicate: isTimeline }, (entries) => entries && edit(entries));
}

function isActivity(entry: TimelineEntry, id: number): entry is ActivityEntry {
  return entry.kind === "activity" && entry.id === id;
}

/** ACT-1: on one contact or one deal. */
export function useLogActivity() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ActivityInput) => api.post<ActivityEntry>("/activities", input),
    onSuccess: () => refreshAfterChange(queryClient),
  });
}

/** Takes a follow-up off the dashboard's list, once it's done or has no date. */
function withoutFollowUp(dashboard: Dashboard, id: number): Dashboard {
  const keep = (entries: ActivityEntry[]) => entries.filter((e) => e.id !== id);
  const { overdue, today, upcoming } = dashboard.follow_ups;
  return { ...dashboard, follow_ups: { overdue: keep(overdue), today: keep(today), upcoming: keep(upcoming) } };
}

/**
 * ACT-2 and ACT-4. The timelines show the change straight away, so a Done box
 * ticks when it's clicked, and a follow-up marked done leaves the dashboard's
 * list at once. Both go back if the save fails.
 */
export function useUpdateActivity() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, changes }: { id: number; changes: ActivityPatch }) => api.patch<ActivityEntry>(`/activities/${id}`, changes),
    onMutate: async ({ id, changes }) => {
      await queryClient.cancelQueries({ predicate: (query) => isTimeline(query) || query.queryKey[0] === keys.dashboard[0] });
      const before = queryClient.getQueriesData<TimelineEntry[]>({ predicate: isTimeline });
      const dashboard = queryClient.getQueryData<Dashboard>(keys.dashboard);
      // Clearing the follow-up date also clears done, as the API does.
      const cleared = changes.follow_up_date === null ? { follow_up_done: false } : {};
      editCachedTimelines(queryClient, (entries) => entries.map((e) => (isActivity(e, id) ? { ...e, ...changes, ...cleared } : e)));
      if (dashboard && (changes.follow_up_done === true || changes.follow_up_date === null)) {
        queryClient.setQueryData(keys.dashboard, withoutFollowUp(dashboard, id));
      }
      return { before, dashboard };
    },
    onError: (_error, _variables, context) => {
      for (const [key, entries] of context?.before ?? []) queryClient.setQueryData(key, entries);
      if (context?.dashboard) queryClient.setQueryData(keys.dashboard, context.dashboard);
    },
    onSettled: () => refreshAfterChange(queryClient),
  });
}

/** DEL-6: only that activity. */
export function useDeleteActivity() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete(`/activities/${id}`),
    onSuccess: (_reply, id) => {
      editCachedTimelines(queryClient, (entries) => entries.filter((e) => !isActivity(e, id)));
      refreshAfterChange(queryClient);
    },
  });
}
