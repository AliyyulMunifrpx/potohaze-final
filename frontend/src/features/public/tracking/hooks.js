import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchPublicTracking,
  saveGallerySelection,
  fetchBookingTracking,
  updateBookingTracking,
  regenerateBookingTracking,
} from "./api.js"; // sesuaikan nama file api-nya
import { driveApiKey, listDriveImages } from "../../user/gallery/drive-api.js"; // sesuaikan path

export function usePublicTracking(token) {
  return useQuery({
    queryKey: ["tracking", token],
    queryFn: () => fetchPublicTracking(token),
    enabled: Boolean(token),
    staleTime: 30 * 1000,
    // Token salah / link dimatikan (404) tidak akan berubah kalau diulang
    retry: (failureCount, error) =>
      error?.response?.status !== 404 && failureCount < 2,
  });
}

// mutateAsync({ items }). Pilihan yang tersimpan langsung dipasang ke cache tracking.
export function useSaveSelection(token) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ items }) => saveGallerySelection({ token, items }),
    onSuccess: (saved) => {
      queryClient.setQueryData(["tracking", token], (previous) =>
        previous?.gallery
          ? { ...previous, gallery: { ...previous.gallery, selection: saved } }
          : previous,
      );
    },
  });
}

// Isi folder Drive publik. Tidak jalan kalau kunci API belum diisi (cek driveApiKey()).
export function useDriveImages(folderId) {
  const apiKey = driveApiKey();

  return useQuery({
    queryKey: ["drive-images", folderId],
    queryFn: ({ signal }) => listDriveImages({ folderId, apiKey, signal }),
    enabled: Boolean(folderId && apiKey),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    retry: 1,
  });
}

// ---- Sisi fotografer: link tracking satu booking ----
const bookingTrackingKey = (bookingId) => ["booking", bookingId, "tracking"];

export function useBookingTracking(bookingId) {
  return useQuery({
    queryKey: bookingTrackingKey(bookingId),
    queryFn: () => fetchBookingTracking(bookingId),
    enabled: Boolean(bookingId),
    staleTime: 30 * 1000,
  });
}

// Respons { enabled, token } langsung dipasang ke cache
function useTrackingMutation(mutationFn) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onSuccess: (data, { bookingId }) =>
      queryClient.setQueryData(bookingTrackingKey(bookingId), data),
  });
}

// mutateAsync({ bookingId, enabled })
export const useSetBookingTracking = () =>
  useTrackingMutation(updateBookingTracking);

// mutateAsync({ bookingId })
export const useRegenerateBookingTracking = () =>
  useTrackingMutation(regenerateBookingTracking);
