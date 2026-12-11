import { queryOptions, useQuery } from "@tanstack/react-query";
import { api } from "./client";
import { keys } from "./keys";
import type { Board } from "./types";

export const pipelineQuery = queryOptions({ queryKey: keys.pipeline, queryFn: () => api.get<Board>("/pipeline") });

/** The board is fetched again every time it's shown (DSH-9). */
export function usePipeline() {
  return useQuery({ ...pipelineQuery, refetchOnMount: "always" });
}
