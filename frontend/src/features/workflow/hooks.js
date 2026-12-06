import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createWorkflow,
  deleteWorkflow,
  fetchWorkflows,
  reorderWorkflows,
  updateWorkflow,
} from "./api.js";

const KEY = ["workflows"];

export function useWorkflows() {
  return useQuery({
    queryKey: KEY,
    queryFn: fetchWorkflows,
    staleTime: 60 * 1000,
  });
}

export function useCreateWorkflow() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createWorkflow,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KEY });
    },
  });
}

// Dipanggil dengan { id, name }
export function useUpdateWorkflow() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, name }) => updateWorkflow(id, name),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KEY });
    },
  });
}

// Dipanggil dengan { id, force }
export function useDeleteWorkflow() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, force }) => deleteWorkflow(id, force),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KEY });
    },
  });
}

export function useReorderWorkflows() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: reorderWorkflows,

    onMutate: async (ids) => {
      await queryClient.cancelQueries({ queryKey: KEY });

      const previous = queryClient.getQueryData(KEY);

      if (previous) {
        const byId = new Map(previous.map((item) => [item.id, item]));

        queryClient.setQueryData(
          KEY,
          ids.map((id, i) => ({
            ...byId.get(id),
            order: i + 1,
          })),
        );
      }

      return { previous };
    },

    onError: (_err, _ids, context) => {
      if (context?.previous) {
        queryClient.setQueryData(KEY, context.previous);
      }
    },

    onSuccess: (list) => {
      if (Array.isArray(list)) {
        queryClient.setQueryData(KEY, list);
      }
    },

    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: KEY });
    },
  });
}
