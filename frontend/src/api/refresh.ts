import type { QueryClient, QueryKey } from "@tanstack/react-query";

/** Every area a change to a record can show up in. */
const AREAS = new Set<unknown>(["organizations", "contacts", "deals", "pipeline", "dashboard"]);

function startsWith(key: QueryKey, prefix: QueryKey): boolean {
  return prefix.every((part, index) => key[index] === part);
}

/**
 * After any change: every list, record, timeline, the board and the dashboard
 * are marked out of date, and those on screen are fetched again (spec 2.7).
 * A deleted record's own queries are only marked, never fetched, so its page
 * doesn't ask for it again while it closes.
 */
export function refreshAfterChange(queryClient: QueryClient, gone: QueryKey[] = []): void {
  for (const key of gone) void queryClient.invalidateQueries({ queryKey: key, refetchType: "none" });
  void queryClient.invalidateQueries({
    predicate: (query) => AREAS.has(query.queryKey[0]) && !gone.some((key) => startsWith(query.queryKey, key)),
  });
}
