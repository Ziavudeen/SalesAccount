import { queryOptions, useQuery } from "@tanstack/react-query";
import { api } from "./client";
import { keys } from "./keys";
import type { Dashboard } from "./types";

export const dashboardQuery = queryOptions({ queryKey: keys.dashboard, queryFn: () => api.get<Dashboard>("/dashboard") });

/** The dashboard is fetched again every time it's shown (DSH-9). */
export function useDashboard() {
  return useQuery({ ...dashboardQuery, refetchOnMount: "always" });
}
