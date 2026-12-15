import api from "../../../lib/api/client.js"; // sesuaikan: samakan dengan import di file api Anda yang lain

// Invoice LEVEL BOOKING: tagihan ke klien. Bisa dibuka kapan saja, termasuk sebelum
// ada pembayaran (untuk menagih DP) dan di status booking apa pun. Kuitansi satu
// pembayaran ada di features/receipt.
//
// Dihitung ulang setiap dibuka (tidak ada snapshot).
//
// tz (opsional): zona IANA yang menimpa zona akun, hanya mengubah field `timezone`.
//
// -> {
//   invoice: { number, status: "PAID" | "UNPAID" | "PARTIAL", generated_at },   // number: "INV-5YNPQD9A"
//   timezone,
//   business: { name, logo_url, instagram, facebook, tiktok, whatsapp, address, google_link },
//   client: { name, whatsapp, client_source, university_or_agency, email, instagram, address },
//   booking: { id, session_type, number_of_people, start_at, end_at, location },
//   items: [{ kind: "PACKAGE" | "ADDITIONAL_COST", name, price, note }],
//   payments: [{ id, payment_no, payment_at, paid, type, note }],   // semua yang sudah masuk
//   summary: { total_price, dp_amount | null, paid_total, remaining, remaining_dp, remaining_installment },
// }
export async function fetchInvoice({ bookingId, tz }) {
  const res = await api.get(`/bookings/${bookingId}/invoice`, {
    params: tz ? { tz } : undefined,
  });
  return res.data.data;
}
