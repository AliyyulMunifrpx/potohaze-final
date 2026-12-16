import { useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../../../../lib/api/client.js"; // sesuaikan path & nama client

// sesuaikan dengan query key di features/user/booking/hooks.js
const BOOKINGS_KEY = ["bookings"];
const bookingKey = (id) => ["booking", id];
const bookingModalKey = (id) => ["booking", id, "modal"];

// total_modal & profit di detail booking ikut berubah, jadi semuanya dimuat ulang
function useRefreshBookingModal() {
  const queryClient = useQueryClient();

  return (bookingId) => {
    queryClient.invalidateQueries({ queryKey: bookingModalKey(bookingId) });
    queryClient.invalidateQueries({ queryKey: bookingKey(bookingId) });
    queryClient.invalidateQueries({ queryKey: BOOKINGS_KEY });
  };
}

// POST /api/bookings/:id/modal
//
// body: { name (1-150), amount (integer 0-500.000.000) }
// Item custom khusus booking ini, urutan terakhir. Khusus trial / PRO
// (akun free: 403 MODAL_LIMIT_REACHED).
//
// Response 201: seluruh modal terbaru ({ items, summary })
async function addBookingModalItem({ bookingId, body }) {
  const res = await api.post(`/bookings/${bookingId}/modal`, body);
  return res.data.data; // sesuaikan kalau client lo sudah meng-unwrap response
}

export function useAddBookingModalItem() {
  const refresh = useRefreshBookingModal();

  return useMutation({
    mutationFn: addBookingModalItem,
    onSuccess: (_data, { bookingId }) => refresh(bookingId),
  });
}

// POST /api/bookings/:id/modal/apply-template
//
// Tanpa body. Menambahkan item template yang belum ada (cocok lewat nama,
// tanpa beda huruf besar / kecil). Semua akun boleh, termasuk free.
//
// Response 200: { items, summary, added }
async function applyModalTemplate({ bookingId }) {
  const res = await api.post(`/bookings/${bookingId}/modal/apply-template`);
  return res.data.data;
}

export function useApplyModalTemplate() {
  const refresh = useRefreshBookingModal();

  return useMutation({
    mutationFn: applyModalTemplate,
    onSuccess: (_data, { bookingId }) => refresh(bookingId),
  });
}

// PATCH /api/bookings/:id/modal/:itemId
//
// body: minimal satu dari { name (1-150), amount (integer 0-500.000.000) }.
// Semua akun boleh, termasuk free.
//
// Response 200: seluruh modal terbaru ({ items, summary })
async function updateBookingModalItem({ bookingId, itemId, body }) {
  const res = await api.patch(`/bookings/${bookingId}/modal/${itemId}`, body);
  return res.data.data;
}

export function useUpdateBookingModalItem() {
  const refresh = useRefreshBookingModal();

  return useMutation({
    mutationFn: updateBookingModalItem,
    onSuccess: (_data, { bookingId }) => refresh(bookingId),
  });
}

// DELETE /api/bookings/:id/modal/:itemId
//
// Semua akun boleh, termasuk free.
// Response 200: seluruh modal terbaru ({ items, summary })
async function deleteBookingModalItem({ bookingId, itemId }) {
  const res = await api.delete(`/bookings/${bookingId}/modal/${itemId}`);
  return res.data.data;
}

export function useDeleteBookingModalItem() {
  const refresh = useRefreshBookingModal();

  return useMutation({
    mutationFn: deleteBookingModalItem,
    onSuccess: (_data, { bookingId }) => refresh(bookingId),
  });
}
