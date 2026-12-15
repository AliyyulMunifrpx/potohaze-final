import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  createCustomer,
  fetchCustomer,
  fetchCustomers,
  fetchCustomerSources,
} from "./api.js";

export function useCustomers(params) {
  return useQuery({
    queryKey: ["customers", params],
    queryFn: () => fetchCustomers(params),
    placeholderData: keepPreviousData,
    staleTime: 30 * 1000,
  });
}

export function useCustomerSources() {
  return useQuery({
    queryKey: ["customers", "sources"],
    queryFn: fetchCustomerSources,
    staleTime: 5 * 60 * 1000,
  });
}

// Cari klien dengan nomor WA persis sama (format 08xxxxxxxxxx).
// `search` di API juga mencocokkan nama dan lainnya, jadi hasilnya
// disaring lagi ke nomor yang sama persis. Tidak ketemu -> null.
export function useCustomerByWhatsapp(whatsapp) {
  return useQuery({
    queryKey: ["customers", "lookup", whatsapp],
    queryFn: async () => {
      const body = await fetchCustomers({ search: whatsapp, limit: 100 });
      return body.data.find((c) => c.whatsapp === whatsapp) ?? null;
    },
    enabled: Boolean(whatsapp),
    staleTime: 30 * 1000,
  });
}

export function useCreateCustomer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createCustomer,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
    },
  });
}
export function useCustomer(id) {
  return useQuery({
    queryKey: ["customer", id],
    queryFn: () => fetchCustomer(id),
    enabled: Boolean(id),
    staleTime: 60 * 1000,
  });
}

import { updateCustomer, deleteCustomer } from "./api.js";

export function useUpdateCustomer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }) => updateCustomer(id, payload),
    onSuccess: (customer, variables) => {
      queryClient.setQueryData(["customer", variables.id], customer);
      queryClient.invalidateQueries({ queryKey: ["customers"] });
    },
  });
}

export function useDeleteCustomer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, force }) => deleteCustomer(id, force),
    onSuccess: (_, variables) => {
      queryClient.removeQueries({
        queryKey: ["customer", variables.id],
      });

      queryClient.invalidateQueries({
        queryKey: ["customers"],
      });
    },
  });
}
