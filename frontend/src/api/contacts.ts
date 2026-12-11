import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import { keys } from "./keys";
import { refreshAfterChange } from "./refresh";
import type { Contact, ContactDeleteImpact, ContactDetail, ContactInput, ContactSaved } from "./types";

export const contactsQuery = queryOptions({ queryKey: keys.contactList, queryFn: () => api.get<Contact[]>("/contacts") });

export function useContacts() {
  return useQuery(contactsQuery);
}

export function useContact(id: number, enabled = true) {
  return useQuery({ queryKey: keys.contact(id), queryFn: () => api.get<ContactDetail>(`/contacts/${id}`), enabled });
}

export function useContactDeleteImpact(id: number, enabled: boolean) {
  return useQuery({
    queryKey: [...keys.contact(id), "delete-impact"],
    queryFn: () => api.get<ContactDeleteImpact>(`/contacts/${id}/delete-impact`),
    enabled,
    staleTime: 0,
  });
}

export function useCreateContact() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ContactInput) => api.post<ContactDetail>("/contacts", input),
    onSuccess: (contact) => {
      queryClient.setQueryData(keys.contact(contact.id), contact);
      refreshAfterChange(queryClient);
    },
  });
}

export function useUpdateContact(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (changes: Partial<ContactInput>) => api.patch<ContactSaved>(`/contacts/${id}`, changes),
    onSuccess: (contact) => {
      queryClient.setQueryData(keys.contact(id), contact);
      refreshAfterChange(queryClient);
    },
  });
}

export function useDeleteContact() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete(`/contacts/${id}`),
    onSuccess: (_reply, id) => refreshAfterChange(queryClient, [keys.contact(id), keys.contactTimeline(id)]),
  });
}
