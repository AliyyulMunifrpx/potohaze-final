import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createChecklistItem,
  deleteChecklistItem,
  fetchChecklistTemplate,
  reorderChecklistTemplate,
  updateChecklistItem,
} from "./api.js";

const KEY = ["checklist-template"];

export function useChecklistTemplate() {
  return useQuery({
    queryKey: KEY,
    queryFn: fetchChecklistTemplate,
    staleTime: 60 * 1000,
  });
}

export function useCreateChecklistItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createChecklistItem,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KEY });
    },
  });
}

// Dipanggil dengan { id, title }
export function useUpdateChecklistItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, title }) => updateChecklistItem(id, title),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KEY });
    },
  });
}

// Dipanggil dengan id
export function useDeleteChecklistItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteChecklistItem,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KEY });
    },
  });
}

export function useReorderChecklistTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: reorderChecklistTemplate,

    // Urutan langsung berubah di layar tanpa menunggu server
    onMutate: async (ids) => {
      await queryClient.cancelQueries({ queryKey: KEY });
      const previous = queryClient.getQueryData(KEY);

      if (previous) {
        const byId = new Map(previous.map((item) => [item.id, item]));
        queryClient.setQueryData(
          KEY,
          ids.map((id, i) => ({ ...byId.get(id), order: i + 1 })),
        );
      }

      return { previous };
    },

    // Gagal -> kembalikan urutan lama
    onError: (_err, _ids, context) => {
      if (context?.previous) queryClient.setQueryData(KEY, context.previous);
    },

    // Berhasil -> pakai daftar terbaru dari server
    onSuccess: (list) => {
      if (Array.isArray(list)) queryClient.setQueryData(KEY, list);
    },

    onSettled: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
}
