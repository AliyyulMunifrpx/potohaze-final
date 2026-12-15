import api from "../../../lib/api/client.js"; // samakan dengan client di features/auth/api.js

// Response: { timezone, today, columns: [{ workflow, count, bookings }], finished: { count, bookings } }
export async function fetchPipeline() {
  const res = await api.get("/pipeline");
  return res.data.data;
}

// workflowId = id tahap tujuan, atau null = tandai semua tahap selesai.
// Response: { moved, booking_status, finished_at, workflow, card }
export async function moveBookingStage({ bookingId, workflowId }) {
  const res = await api.put(`/pipeline/bookings/${bookingId}/stage`, {
    workflow_id: workflowId,
  });
  return res.data.data;
}
