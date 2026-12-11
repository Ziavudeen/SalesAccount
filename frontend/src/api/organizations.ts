import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import { keys } from "./keys";
import { refreshAfterChange } from "./refresh";
import type { OrganizationDeleteImpact, OrganizationDetail, OrganizationInput, OrganizationListItem } from "./types";

export const organizationsQuery = queryOptions({
  queryKey: keys.organizationList,
  queryFn: () => api.get<OrganizationListItem[]>("/organizations"),
});

export function useOrganizations() {
  return useQuery(organizationsQuery);
}

export function useOrganization(id: number, enabled = true) {
  return useQuery({ queryKey: keys.organization(id), queryFn: () => api.get<OrganizationDetail>(`/organizations/${id}`), enabled });
}

export function useOrganizationDeleteImpact(id: number, enabled: boolean) {
  return useQuery({
    queryKey: [...keys.organization(id), "delete-impact"],
    queryFn: () => api.get<OrganizationDeleteImpact>(`/organizations/${id}/delete-impact`),
    enabled,
    staleTime: 0,
  });
}

export function useCreateOrganization() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: OrganizationInput) => api.post<OrganizationDetail>("/organizations", input),
    onSuccess: (organization) => {
      queryClient.setQueryData(keys.organization(organization.id), organization);
      refreshAfterChange(queryClient);
    },
  });
}

export function useUpdateOrganization(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (changes: Partial<OrganizationInput>) => api.patch<OrganizationDetail>(`/organizations/${id}`, changes),
    onSuccess: (organization) => {
      queryClient.setQueryData(keys.organization(id), organization);
      refreshAfterChange(queryClient);
    },
  });
}

export function useDeleteOrganization() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete(`/organizations/${id}`),
    onSuccess: (_reply, id) => refreshAfterChange(queryClient, [keys.organization(id)]),
  });
}
