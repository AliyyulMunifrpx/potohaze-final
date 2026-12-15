import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createModalTemplate,
  deleteModalTemplate,
  fetchModalTemplate,
  reorderModalTemplate,
  updateModalTemplate,
} from "./api.js";

const KEY = ["modal-template"];

export function useModalTemplate() {
  return useQuery({
    queryKey: KEY,
    queryFn: fetchModalTemplate,
    staleTime: 60 * 1000,
  });
}

export function useCreateModalTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createModalTemplate,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KEY });
    },
  });
}

export function useUpdateModalTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }) => updateModalTemplate(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KEY });
    },
  });
}

export function useDeleteModalTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteModalTemplate,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KEY });
    },
  });
}

export function useReorderModalTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: reorderModalTemplate,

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
