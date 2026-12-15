import api from "../../../lib/api/client.js"; // sesuaikan: samakan dengan import di file api Anda yang lain

// Kuitansi untuk SATU pembayaran (bukti pembayaran yang sudah masuk). Endpoint-nya
// tetap .../payments/:paymentId/invoice. Invoice booking (untuk menagih) endpoint-nya
// lain: GET /bookings/:id/invoice.
//
// Backend hanya mengirim data; tampilan dan PDF dibuat di frontend. Dihitung ulang
// setiap dibuka (tidak ada snapshot).
//
// tz (opsional): zona IANA yang menimpa zona akun, hanya mengubah field `timezone`
// di respons. Semua tanggal tetap ISO UTC.
//
// -> {
//   invoice: { number, type, issued_at },        // number: "INV-5YNPQD9A-002"
//   timezone,
//   business: { name, logo_url, instagram, facebook, tiktok, whatsapp, address, google_link },
//   client: { name, whatsapp, client_source, university_or_agency, email, instagram, address },
//   booking: { id, session_type, number_of_people, start_at, end_at, location },
//   items: [{ kind: "PACKAGE" | "ADDITIONAL_COST", name, price, note }],
//   payment: { id, payment_no, payment_at, paid, type, note },
//   previous_payments: [{ payment_no, payment_at, paid, type }],
//   summary: { total_price, paid_before, paid, paid_total, remaining, remaining_dp, remaining_installment, is_paid_off },
// }
export async function fetchReceipt({ bookingId, paymentId, tz }) {
  const res = await api.get(
    `/bookings/${bookingId}/payments/${paymentId}/invoice`,
    { params: tz ? { tz } : undefined },
  );
  return res.data.data;
}
