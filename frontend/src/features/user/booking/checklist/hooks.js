import { useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../../../../lib/api/client.js"; // sesuaikan path & nama client

// sesuaikan dengan query key useBookingChecklist
const bookingChecklistKey = (id) => ["booking", id, "checklist"];

function useRefreshBookingChecklist() {
  const queryClient = useQueryClient();

  return (bookingId) => {
    queryClient.invalidateQueries({ queryKey: bookingChecklistKey(bookingId) });
  };
}

// Ubah satu item di cache lalu hitung ulang ringkasan progres.
// Server tidak mengirim summary untuk PATCH, jadi dihitung dari daftar item.
function patchItem(old, itemId, patch) {
  if (!old?.items) return old;

  const items = old.items.map((item) =>
    item.id === itemId ? { ...item, ...patch } : item,
  );

  return {
    ...old,
    items,
    summary: {
      ...old.summary,
      total: items.length,
      done: items.filter((item) => item.is_done).length,
    },
  };
}

// POST /api/bookings/:id/checklist
//
// body: { title (1-150) }
// Item custom khusus booking ini, urutan terakhir. Khusus trial / PRO
// (akun free: 403 CHECKLIST_LIMIT_REACHED).
//
// Response 201: seluruh checklist terbaru ({ items, summary })
async function addBookingChecklistItem({ bookingId, body }) {
  const res = await api.post(`/bookings/${bookingId}/checklist`, body);
  return res.data.data; // sesuaikan kalau client lo sudah meng-unwrap response
}

export function useAddBookingChecklistItem() {
  const refresh = useRefreshBookingChecklist();

  return useMutation({
    mutationFn: addBookingChecklistItem,
    onSuccess: (_data, { bookingId }) => refresh(bookingId),
  });
}

// POST /api/bookings/:id/checklist/apply-template
//
// Tanpa body. Menarik item template yang belum ada di booking (cocok lewat
// judul, tanpa beda huruf besar / kecil). Item yang sudah ada tidak diubah.
// Plan trial / aktif (tulis).
//
// Response 200: { items, summary, added }
async function applyChecklistTemplate({ bookingId }) {
  const res = await api.post(`/bookings/${bookingId}/checklist/apply-template`);
  return res.data.data;
}

export function useApplyChecklistTemplate() {
  const refresh = useRefreshBookingChecklist();

  return useMutation({
    mutationFn: applyChecklistTemplate,
    onSuccess: (_data, { bookingId }) => refresh(bookingId),
  });
}

// PATCH /api/bookings/:id/checklist/:itemId
//
// body: minimal satu dari { is_done (boolean), title (1-150) }, kirim hanya yang berubah.
// is_done true mencatat done_at (sekali), false mengosongkan done_at.
// Plan trial / aktif (tulis).
//
// Response 200: satu item { id, title, order, is_done, done_at }
//
// Centang bersifat optimistic: tampilan langsung berubah, kalau server menolak
// item dikembalikan ke kondisi semula (dan error ditangani pemanggil).
async function updateBookingChecklistItem({ bookingId, itemId, body }) {
  const res = await api.patch(
    `/bookings/${bookingId}/checklist/${itemId}`,
    body,
  );
  return res.data.data;
}

export function useUpdateBookingChecklistItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateBookingChecklistItem,

    onMutate: async ({ bookingId, itemId, body }) => {
      // Ganti judul tidak perlu optimistic, hanya centang
      if (typeof body.is_done !== "boolean") return {};

      const key = bookingChecklistKey(bookingId);
      await queryClient.cancelQueries({ queryKey: key });

      const previousItem = queryClient
        .getQueryData(key)
        ?.items?.find((item) => item.id === itemId);

      queryClient.setQueryData(key, (old) =>
        patchItem(old, itemId, {
          is_done: body.is_done,
          // server hanya mencatat done_at sekali, jadi pertahankan yang lama
          done_at: body.is_done
            ? (previousItem?.done_at ?? new Date().toISOString())
            : null,
        }),
      );

      return { key, previousItem };
    },

    onError: (_error, { itemId }, context) => {
      if (!context?.key || !context.previousItem) return;

      // Kembalikan hanya item ini, supaya centang lain yang sedang jalan tidak ikut tertimpa
      queryClient.setQueryData(context.key, (old) =>
        patchItem(old, itemId, context.previousItem),
      );
    },

    onSuccess: (item, { bookingId, itemId }) => {
      queryClient.setQueryData(bookingChecklistKey(bookingId), (old) =>
        patchItem(old, itemId, item),
      );
    },

    onSettled: (_data, _error, { bookingId }) => {
      queryClient.invalidateQueries({
        queryKey: bookingChecklistKey(bookingId),
      });
    },
  });
}

// DELETE /api/bookings/:id/checklist/:itemId
//
// Hapus dari booking ini saja (template dan booking lain tidak terpengaruh).
// Plan trial / aktif (tulis).
//
// Response 200: seluruh checklist terbaru ({ items, summary })
async function deleteBookingChecklistItem({ bookingId, itemId }) {
  const res = await api.delete(`/bookings/${bookingId}/checklist/${itemId}`);
  return res.data.data;
}

export function useDeleteBookingChecklistItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteBookingChecklistItem,
    onSuccess: (data, { bookingId }) => {
      const key = bookingChecklistKey(bookingId);
      if (data?.items) queryClient.setQueryData(key, data);
      queryClient.invalidateQueries({ queryKey: key });
    },
  });
}
