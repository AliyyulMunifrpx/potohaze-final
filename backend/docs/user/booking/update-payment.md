# PATCH /api/bookings/:id/payments/:paymentId

Ubah pembayaran. Kirim hanya field yang berubah (minimal satu). `payment_no` tidak bisa diubah.

**Auth**: cookie. Semua akun boleh.

## Body (semua opsional, minimal satu)

| Field | Tipe | Keterangan |
|---|---|---|
| `paid` | integer | 1 – 500.000.000; dicek lagi terhadap total tagihan |
| `type` | string | `DP` \| `INSTALLMENT` \| `FULL` |
| `payment_at` | ISO 8601 | |
| `note` | string \| null | string kosong / `null` → dihapus |

## Response 200

Sama seperti create: `{ data: { payment, summary } }` (`summary` membawa `remaining`, `remaining_dp`, `remaining_installment`).

Batas dicek kalau `paid` atau `type` diubah: hasil bertipe `DP` dicek ke `dp_amount`, hasil bertipe `INSTALLMENT` / `FULL` dicek ke jatah cicilan (`total_price` - `dp_amount`). Dihitung tanpa payment yang sedang diedit. Mengedit `note` / `payment_at` saja nggak dicek, jadi pembayaran lama yang sudah melebihi batas tetap bisa dikoreksi catatannya.

## Error

| Status | Code | Keterangan |
|---|---|---|
| 400 | `PAYMENT_EXCEEDS_REMAINING` | nominal baru + payment lain > `total_price`; `details.remaining` = batas maksimal untuk payment ini |
| 400 | `DP_EXCEEDS_LIMIT` | hasil edit bertipe `DP` dan total DP melewati `dp_amount`. `details: { dp_amount, dp_paid, remaining_dp }` (tanpa payment ini) |
| 400 | `DP_AMOUNT_NOT_SET` | hasil edit bertipe `DP` tapi booking belum punya `dp_amount` |
| 400 | `INSTALLMENT_EXCEEDS_LIMIT` | hasil edit bertipe `INSTALLMENT` / `FULL` dan total cicilan + pelunasan melewati jatah cicilan. `details: { installment_limit, installment_paid, remaining_installment }` (tanpa payment ini) |
| 400 | pesan validasi | body kosong / field salah, `paymentId` bukan UUID |
| 404 | `BOOKING_NOT_FOUND` | |
| 404 | `PAYMENT_NOT_FOUND` | |
