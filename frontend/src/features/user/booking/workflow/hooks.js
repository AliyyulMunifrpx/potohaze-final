import { useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../../../../lib/api/client.js"; // sesuaikan path & nama client

// sesuaikan dengan query key useBookingWorkflows (data cache = array tahap)
const bookingWorkflowsKey = (id) => ["booking", id, "workflows"];
const bookingKey = (id) => ["booking", id];
const BOOKINGS_KEY = ["bookings"];
// Tahap sekarang ikut berubah, jadi kartu pipeline dan kalender perlu dimuat ulang
const PIPELINE_KEY = ["pipeline"]; // sesuaikan
const CALENDAR_KEY = ["calendar"]; // sesuaikan

// Setelah tahap berubah: isi cache daftar dari response (kalau ada), lalu muat ulang
// yang terdampak. Status booking bisa ikut berubah (COMPLETED <-> CONFIRMED), jadi
// detail dan daftar booking juga dimuat ulang.
function useAfterStepsChange() {
  const queryClient = useQueryClient();

  return (bookingId, steps) => {
    if (Array.isArray(steps)) {
      queryClient.setQueryData(bookingWorkflowsKey(bookingId), steps);
    }

    queryClient.invalidateQueries({ queryKey: bookingWorkflowsKey(bookingId) });
    queryClient.invalidateQueries({
      queryKey: bookingKey(bookingId),
      exact: true,
    });
    queryClient.invalidateQueries({ queryKey: BOOKINGS_KEY });
    queryClient.invalidateQueries({ queryKey: PIPELINE_KEY });
    queryClient.invalidateQueries({ queryKey: CALENDAR_KEY });
  };
}

// POST /api/bookings/:id/workflows
//
// body: { name (1-100), deadline? (ISO 8601 + offset | null) }
// Tahap custom khusus booking ini, selalu di urutan paling akhir. Khusus trial / PRO
// (akun free: 403 PRO_REQUIRED). Booking CANCELLED ditolak (409 BOOKING_CANCELLED),
// maksimal 50 tahap (400 TOO_MANY_STEPS). Booking COMPLETED dibuka lagi ke CONFIRMED.
//
// Response 201: { booking_status, step, steps }
async function addWorkflowStep({ bookingId, body }) {
  const res = await api.post(`/bookings/${bookingId}/workflows`, body);
  return res.data.data; // sesuaikan kalau client lo sudah meng-unwrap response
}

export function useAddWorkflowStep() {
  const afterChange = useAfterStepsChange();

  return useMutation({
    mutationFn: addWorkflowStep,
    onSuccess: (data, { bookingId }) => afterChange(bookingId, data?.steps),
  });
}

// PUT /api/bookings/:id/workflows/order
//
// body: { ids } berisi SEMUA id tahap booking dari yang pertama sampai terakhir
// (tidak boleh kurang, lebih, atau duplikat: 400 STEP_ORDER_MISMATCH). Khusus trial / PRO.
//
// Response 200: { steps } dengan order sudah dinomori ulang 1..n
async function reorderWorkflowSteps({ bookingId, ids }) {
  const res = await api.put(`/bookings/${bookingId}/workflows/order`, { ids });
  return res.data.data;
}

export function useReorderWorkflowSteps() {
  const afterChange = useAfterStepsChange();

  return useMutation({
    mutationFn: reorderWorkflowSteps,
    onSuccess: (data, { bookingId }) => afterChange(bookingId, data?.steps),
  });
}

// PATCH /api/bookings/:id/workflows/:stepId
//
// body: minimal satu dari { name (1-100 | null), deadline, finish_at }.
//   name null = kembali ke nama template (tahap custom: 400 STEP_NAME_REQUIRED).
//   Mengganti nama tahap template khusus trial / PRO; tahap custom semua plan.
//   Satu request yang memuat name untuk tahap template di akun free ditolak seluruhnya.
//
// Response 200: satu tahap + skipped (tahap sebelumnya yang ikut diselesaikan saat lompat)
async function updateWorkflowStep({ bookingId, stepId, body }) {
  const res = await api.patch(
    `/bookings/${bookingId}/workflows/${stepId}`,
    body,
  );
  return res.data.data;
}

export function useUpdateWorkflowStep() {
  const queryClient = useQueryClient();
  const afterChange = useAfterStepsChange();

  return useMutation({
    mutationFn: updateWorkflowStep,
    onSuccess: (data, { bookingId }) => {
      if (data) {
        const { skipped = [], ...step } = data;
        const patched = [step, ...skipped];

        // tahap yang diubah + tahap yang ikut diselesaikan langsung diperbarui di cache
        queryClient.setQueryData(bookingWorkflowsKey(bookingId), (old) =>
          Array.isArray(old)
            ? old.map((row) => patched.find((p) => p.id === row.id) ?? row)
            : old,
        );
      }

      afterChange(bookingId);
    },
  });
}

// DELETE /api/bookings/:id/workflows/:stepId
//
// Hapus dari booking ini saja. Tahap template: trial / PRO (403 PRO_REQUIRED) dan tidak bisa
// dikembalikan; tahap custom: semua plan. Urutan sisa tidak dinomori ulang.
//
// Response 200: { booking_status, steps }
async function deleteWorkflowStep({ bookingId, stepId }) {
  const res = await api.delete(`/bookings/${bookingId}/workflows/${stepId}`);
  return res.data.data;
}

export function useDeleteWorkflowStep() {
  const afterChange = useAfterStepsChange();

  return useMutation({
    mutationFn: deleteWorkflowStep,
    onSuccess: (data, { bookingId }) => afterChange(bookingId, data?.steps),
  });
}
