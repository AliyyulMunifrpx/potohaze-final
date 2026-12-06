# Payment (pembayaran booking)

Pembayaran dicatat per booking (DP, cicilan, pelunasan). Semua endpoint ada di bawah `/api/bookings/:id/payments`, jadi otomatis kena guard auth.

## Aturan

- **Hanya milik sendiri**: booking milik user lain → `404 BOOKING_NOT_FOUND`.
- **`payment_no` dibuat server**, berurutan per booking: `"001"`, `"002"`, ... Tidak boleh dikirim client (request ditolak validasi).
- **Tidak boleh bayar lebih** dari sisa tagihan → `400 PAYMENT_EXCEEDS_REMAINING` dengan `details.remaining`. Pas lunas (sisa 0) boleh.
- **Sisa tagihan dihitung**, tidak disimpan (lihat [Sisa tagihan](#sisa-tagihan)). Kalau biaya tambahan ditambah/dihapus, `total_price` ikut berubah dan sisanya otomatis ikut.
- **Total dibagi dua jatah.** Jatah DP = `dp_amount`, jatah cicilan = `total_price` - `dp_amount` (`dp_amount` kosong dihitung 0, jadi jatah cicilan = total).
  - Pembayaran `DP`: total DP nggak boleh melebihi `dp_amount` (`400 DP_EXCEEDS_LIMIT`), dan booking tanpa `dp_amount` menolak pembayaran DP (`400 DP_AMOUNT_NOT_SET`).
  - Pembayaran `INSTALLMENT` dan `FULL` (keduanya masuk jatah cicilan): total keduanya nggak boleh melebihi jatah cicilan (`400 INSTALLMENT_EXCEEDS_LIMIT`). Jadi cicilan nggak bisa "memakan" jatah DP, dan sisa DP selalu masih muat di sisa total.
  - Klien bayar lunas sekaligus: catat sebagian sebagai `DP` (sebesar `dp_amount`) dan sisanya `FULL`. Pelunasan `FULL` nggak bisa menutup DP yang belum dibayar.
  - Lihat [dp-amount](dp-amount.md).
- `paid`: integer 1 – 500.000.000. `type`: `DP` | `INSTALLMENT` | `FULL`. `payment_at` opsional (ISO 8601), default sekarang. `note` opsional, maks 1000 karakter.
- Booking yang sudah punya payment tidak bisa dihapus (`BOOKING_HAS_PAYMENTS`); hapus payment-nya dulu.
- **Plan**: semua akun boleh baca dan menulis pembayaran; tidak ada kuota.
- Edit nominal atau tipe juga dicek ke aturan di atas, dihitung tanpa payment yang sedang diedit. Edit catatan / tanggal saja nggak dicek.

## Bentuk response

```json
{
  "data": {
    "payment": {
      "id": "uuid",
      "payment_no": "001",
      "payment_at": "2026-11-26T03:00:00.000Z",
      "paid": 300000,
      "type": "DP",
      "note": null
    },
    "summary": {
      "total_price": 1000000,
      "paid": 300000,
      "remaining": 700000,
      "remaining_dp": 0,
      "remaining_installment": 700000
    }
  }
}
```

`summary` selalu ikut, jadi frontend tidak perlu hitung sendiri atau fetch ulang booking.

## Sisa tagihan

| Field | Rumus |
|---|---|
| `remaining` | sisa total (DP + cicilan) = `total_price` - semua pembayaran |
| `remaining_dp` | `max(0, dp_amount - pembayaran bertipe DP)`; `0` kalau `dp_amount` belum diisi |
| `remaining_installment` | sisa jatah cicilan = `remaining - remaining_dp` (= `total_price - dp_amount` - cicilan / pelunasan yang sudah dibayar) |

Selalu berlaku: `remaining` = `remaining_dp` + `remaining_installment`.

Contoh: total 1.000.000, `dp_amount` 300.000, sudah bayar DP 100.000 dan cicilan 200.000 -> `remaining` 700.000, `remaining_dp` 200.000, `remaining_installment` 500.000.

Field yang sama ada di detail booking dan di `summary` invoice (dihitung sampai pembayaran itu). Data lama yang dicatat sebelum batas jatah ada bisa saja melebihi jatah; angkanya tetap dihitung dengan rumus di atas dan nggak pernah minus.

## Endpoint

| Method | URL | Doc |
|---|---|---|
| GET | `/api/bookings/:id/payments` | [list-payments.md](list-payments.md) |
| POST | `/api/bookings/:id/payments` | [create-payment.md](create-payment.md) |
| PATCH | `/api/bookings/:id/payments/:paymentId` | [update-payment.md](update-payment.md) |
| DELETE | `/api/bookings/:id/payments/:paymentId` | [delete-payment.md](delete-payment.md) |

## Error umum

| Status | Code | Arti |
|---|---|---|
| 401 | `UNAUTHORIZED` / `SESSION_EXPIRED` | belum login / session habis |
| 404 | `BOOKING_NOT_FOUND` | booking tidak ada / bukan milik user |
| 404 | `PAYMENT_NOT_FOUND` | payment tidak ada di booking itu |
| 400 | `PAYMENT_EXCEEDS_REMAINING` | nominal melebihi sisa, `details.remaining` |
| 400 | `DP_EXCEEDS_LIMIT` | total DP melewati `dp_amount`, `details: { dp_amount, dp_paid, remaining_dp }` |
| 400 | `DP_AMOUNT_NOT_SET` | pembayaran `DP` tapi booking belum punya `dp_amount` |
| 400 | `INSTALLMENT_EXCEEDS_LIMIT` | cicilan / pelunasan melewati jatah cicilan, `details: { installment_limit, installment_paid, remaining_installment }` |
| 400 | pesan validasi Joi | body / param tidak valid |
