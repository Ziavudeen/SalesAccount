import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import { keys } from "./keys";
import type { Dashboard, Settings } from "./types";

export function useSettings() {
  return useQuery({ queryKey: keys.settings, queryFn: () => api.get<Settings>("/settings") });
}

/**
 * TGT-1 and DSH-8: the dashboard shows the new target as soon as it's saved,
 * then is fetched again.
 */
export function useUpdateTarget() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (monthlyTarget: number) => api.put<Settings>("/settings", { monthly_target: monthlyTarget }),
    onSuccess: (settings) => {
      queryClient.setQueryData(keys.settings, settings);
      queryClient.setQueryData<Dashboard>(keys.dashboard, (dashboard) => dashboard && { ...dashboard, monthly_target: settings.monthly_target });
      void queryClient.invalidateQueries({ queryKey: keys.dashboard });
    },
  });
}
