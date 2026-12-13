import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchGallery,
  saveGallery,
  sendGallery,
  deleteGallery,
} from "./api.js"; // sesuaikan nama file api-nya

// Key di bawah ["booking", id], jadi ikut kadaluarsa kalau booking di-invalidate.
// PERHATIAN: data bisa null (belum ada gallery) dan itu sah. Jangan bungkus dengan
// QueryState (ia menganggap data kosong sebagai gagal muat); cek isLoading dan error sendiri.
export function useGallery(bookingId) {
  return useQuery({
    queryKey: ["booking", bookingId, "gallery"],
    queryFn: () => fetchGallery(bookingId),
    enabled: Boolean(bookingId),
    staleTime: 30 * 1000,
  });
}

function useGalleryMutation(mutationFn) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onSuccess: (_, { bookingId }) =>
      queryClient.invalidateQueries({
        queryKey: ["booking", bookingId, "gallery"],
      }),
  });
}

// mutateAsync({ bookingId, payload })
export const useSaveGallery = () => useGalleryMutation(saveGallery);

// mutateAsync({ bookingId }) -> gallery yang sudah OPEN
export const useSendGallery = () => useGalleryMutation(sendGallery);

// mutateAsync({ bookingId })
export const useDeleteGallery = () => useGalleryMutation(deleteGallery);
