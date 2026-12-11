import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import { keys } from "./keys";
import { refreshAfterChange } from "./refresh";
import type { Deal, DealDeleteImpact, DealInput } from "./types";

export const dealsQuery = queryOptions({ queryKey: keys.dealList, queryFn: () => api.get<Deal[]>("/deals") });

export function useDeals() {
  return useQuery(dealsQuery);
}

export function useDeal(id: number, enabled = true) {
  return useQuery({ queryKey: keys.deal(id), queryFn: () => api.get<Deal>(`/deals/${id}`), enabled });
}

export function useDealDeleteImpact(id: number, enabled: boolean) {
  return useQuery({
    queryKey: [...keys.deal(id), "delete-impact"],
    queryFn: () => api.get<DealDeleteImpact>(`/deals/${id}/delete-impact`),
    enabled,
    staleTime: 0,
  });
}

export function useCreateDeal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: DealInput) => api.post<Deal>("/deals", input),
    onSuccess: (deal) => {
      queryClient.setQueryData(keys.deal(deal.id), deal);
      refreshAfterChange(queryClient);
    },
  });
}

export function useUpdateDeal(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (changes: Partial<DealInput>) => api.patch<Deal>(`/deals/${id}`, changes),
    onSuccess: (deal) => {
      queryClient.setQueryData(keys.deal(id), deal);
      refreshAfterChange(queryClient);
    },
  });
}

export function useDeleteDeal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete(`/deals/${id}`),
    onSuccess: (_reply, id) => refreshAfterChange(queryClient, [keys.deal(id), keys.dealTimeline(id)]),
  });
}
