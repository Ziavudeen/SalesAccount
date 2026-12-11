import type { QueryClient } from "@tanstack/react-query";
import { contactsQuery } from "./contacts";
import { dashboardQuery } from "./dashboard";
import { dealsQuery } from "./deals";
import { organizationsQuery } from "./organizations";
import { pipelineQuery } from "./pipeline";

// Each section's data, asked for as soon as its address is opened rather than
// once the screen has drawn its placeholder, which saves the time that takes
// (PERF-1). The screen's own query then joins the request already on its way.
const SECTIONS: Record<string, (queryClient: QueryClient) => Promise<void>> = {
  // The dashboard and the board are fetched again every time they're shown (DSH-9).
  "/": (queryClient) => queryClient.prefetchQuery({ ...dashboardQuery, staleTime: 0 }),
  "/pipeline": (queryClient) => queryClient.prefetchQuery({ ...pipelineQuery, staleTime: 0 }),
  // The lists only when what's kept is out of date, as their screens do.
  "/organizations": (queryClient) => queryClient.prefetchQuery(organizationsQuery),
  "/contacts": (queryClient) => queryClient.prefetchQuery(contactsQuery),
  "/deals": (queryClient) => queryClient.prefetchQuery(dealsQuery),
};

export function prefetchSection(queryClient: QueryClient, pathname: string): void {
  void SECTIONS[pathname]?.(queryClient);
}
