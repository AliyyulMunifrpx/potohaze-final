import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createAdditionalCost,
  deleteAdditionalCost,
  fetchAdditionalCosts,
  updateAdditionalCost,
} from "./api.js";

const KEY = ["additional-costs"];

export function useAdditionalCosts() {
  return useQuery({
    queryKey: KEY,
    queryFn: () => fetchAdditionalCosts(),
    staleTime: 60 * 1000,
  });
}

export function useCreateAdditionalCost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createAdditionalCost,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KEY });
    },
  });
}

// Dipanggil dengan { id, name }
export function useUpdateAdditionalCost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, name }) => updateAdditionalCost(id, name),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KEY });
    },
  });
}

// Dipanggil dengan id
export function useDeleteAdditionalCost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteAdditionalCost,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KEY });
    },
  });
}
