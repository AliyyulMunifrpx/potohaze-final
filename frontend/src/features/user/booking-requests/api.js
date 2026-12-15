import api from "../../../lib/api/client.js";

const PAGE_SIZE = 20;

// Daftar permintaan booking (cursor pagination)
export async function fetchBookingRequests({ status = "PENDING", cursor }) {
  const params = {
    status,
    limit: PAGE_SIZE,
    ...(cursor ? { cursor } : {}),
  };

  const res = await api.get("/booking-requests", { params });
  return res.data;
}

// Jumlah permintaan menunggu
export async function fetchPendingRequestCount() {
  const res = await api.get("/booking-requests", {
    params: {
      status: "PENDING",
      limit: 1,
    },
  });

  return res.data;
}

// Terima permintaan booking
export async function acceptBookingRequest({ id, body }) {
  const res = await api.post(`/booking-requests/${id}/accept`, body ?? {});

  return res.data;
}

// Tolak permintaan booking
export async function rejectBookingRequest(id) {
  const res = await api.post(`/booking-requests/${id}/reject`);

  return res.data;
}
