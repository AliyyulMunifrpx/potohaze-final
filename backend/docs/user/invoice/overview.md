# Invoice

Backend mengirim **data JSON**; tampilan dan PDF dibuat di frontend. Ada dua jenis:

| Jenis | Endpoint | Untuk | Doc |
| --- | --- | --- | --- |
| Invoice booking | `GET /api/bookings/:id/invoice` | **menagih** klien (DP / sisa tagihan), bisa dibuka sebelum ada pembayaran | [get-booking-invoice.md](get-booking-invoice.md) |
| Kuitansi pembayaran | `GET /api/bookings/:id/payments/:paymentId/invoice` | bukti **satu pembayaran** yang sudah masuk (DP, cicilan, lunas) | [get-invoice.md](get-invoice.md) |

## Aturan

- Nggak ada tabel invoice dan nggak ada penyimpanan: semua dihitung dari booking + pembayaran setiap dibuka, jadi selalu data terbaru.
- Nomor diturunkan dari id booking: invoice booking `INV-` + 8 karakter terakhir id (huruf besar), kuitansi pembayaran memakai nomor itu + `-` + `payment_no` (mis. `INV-5YNPQD9A` dan `INV-5YNPQD9A-002`).
- Jenis kuitansi ikut `type` pembayaran: `DP` (kuitansi DP), `INSTALLMENT` (cicilan), `FULL` (lunas).
- Hanya milik sendiri: booking user lain -> `404 BOOKING_NOT_FOUND`.
- Hanya untuk user login; belum ada link publik untuk klien.
- Lihat juga [payment-overview.md](../booking/payment-overview.md).
