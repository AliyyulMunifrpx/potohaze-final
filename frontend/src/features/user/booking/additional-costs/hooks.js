import { useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../../../../lib/api/client.js"; // sesuaikan path & nama client

// sesuaikan dengan query key di features/user/booking/hooks.js
const BOOKINGS_KEY = ["bookings"];
const bookingKey = (id) => ["booking", id];

// total_price & profit berubah -> detail dan daftar booking dimuat ulang
function useRefreshBooking() {
  const queryClient = useQueryClient();

  return (bookingId) => {
    queryClient.invalidateQueries({ queryKey: bookingKey(bookingId) });
    queryClient.invalidateQueries({ queryKey: BOOKINGS_KEY });
  };
}

// POST /api/bookings/:id/additional-costs
//
// Dua bentuk body (tepat salah satu):
//   dari master : { additional_cost_id, price, note? }
//   custom      : { name, price, note? }   (khusus trial / PRO)
//
// Response 201: { data: <Booking detail> }
async function addBookingCost({ bookingId, body }) {
  const res = await api.post(`/bookings/${bookingId}/additional-costs`, body);
  return res.data.data; // sesuaikan kalau client lo sudah meng-unwrap response
}

export function useAddBookingCost() {
  const refresh = useRefreshBooking();

  return useMutation({
    mutationFn: addBookingCost,
    onSuccess: (_booking, { bookingId }) => refresh(bookingId),
  });
}

// PATCH /api/bookings/:id/additional-costs/:costId
//
// costId = additional_costs[].id di detail booking (bukan additional_cost_id).
// body: minimal satu dari { price, note, name }.
//   note kosong / null menghapus catatan.
//   name hanya untuk biaya custom (is_custom: true), selain itu NAME_NOT_EDITABLE.
// Tidak butuh PRO.
//
// Response 200: { data: <Booking detail> }
async function updateBookingCost({ bookingId, costId, body }) {
  const res = await api.patch(
    `/bookings/${bookingId}/additional-costs/${costId}`,
    body,
  );
  return res.data.data;
}

export function useUpdateBookingCost() {
  const refresh = useRefreshBooking();

  return useMutation({
    mutationFn: updateBookingCost,
    onSuccess: (_booking, { bookingId }) => refresh(bookingId),
  });
}

// DELETE /api/bookings/:id/additional-costs/:costId
//
// costId = additional_costs[].id di detail booking.
// Response 200: { data: <Booking detail> } dengan total_price terbaru.
async function deleteBookingCost({ bookingId, costId }) {
  const res = await api.delete(
    `/bookings/${bookingId}/additional-costs/${costId}`,
  );
  return res.data.data;
}

export function useDeleteBookingCost() {
  const refresh = useRefreshBooking();

  return useMutation({
    mutationFn: deleteBookingCost,
    onSuccess: (_booking, { bookingId }) => refresh(bookingId),
  });
}
