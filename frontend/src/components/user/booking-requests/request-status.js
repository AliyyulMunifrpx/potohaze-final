// Taruh sebagai components/user/booking-requests/request-status.js
// Label dan nada <UniversalTag> untuk status permintaan booking.
export const REQUEST_STATUS = {
  PENDING: { label: "Menunggu", tone: "warning" },
  ACCEPTED: { label: "Diterima", tone: "success" },
  REJECTED: { label: "Ditolak", tone: "danger" },
};

export const STATUS_OPTIONS = [
  { value: "PENDING", label: "Menunggu" },
  { value: "ACCEPTED", label: "Diterima" },
  { value: "REJECTED", label: "Ditolak" },
];
