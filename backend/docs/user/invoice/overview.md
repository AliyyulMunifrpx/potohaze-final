# Invoice

Invoice untuk tiap pembayaran booking (DP, cicilan, lunas). Backend mengirim **data JSON**; tampilan dan PDF dibuat di frontend.

| Method | URL                                             | Doc                              |
| ------ | ----------------------------------------------- | -------------------------------- |
| GET    | `/api/bookings/:id/payments/:paymentId/invoice` | [get-invoice.md](get-invoice.md) |

## Aturan

- Satu invoice = satu pembayaran. Jenisnya ikut `type` pembayaran: `DP` (invoice DP), `INSTALLMENT` (invoice cicilan), `FULL` (invoice lunas).
- Nggak ada tabel invoice dan nggak ada penyimpanan: semua dihitung dari booking + pembayaran setiap dibuka.
- Nomor invoice diturunkan dari id booking dan `payment_no`, bukan nomor urut per user.
- Hanya milik sendiri: booking user lain -> `404 BOOKING_NOT_FOUND`.
- Hanya untuk user login; belum ada link publik untuk klien.
- Lihat juga [payment-overview.md](../booking/payment-overview.md).
