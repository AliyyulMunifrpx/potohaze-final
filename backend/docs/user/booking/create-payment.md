# POST /api/bookings/:id/payments

Catat pembayaran baru. `payment_no` dibuat otomatis.

**Auth**: cookie. Semua akun boleh.

## Body

| Field        | Tipe     | Wajib | Keterangan                      |
| ------------ | -------- | ----- | ------------------------------- |
| `paid`       | integer  | ya    | 1 – 500.000.000                 |
| `type`       | string   | ya    | `DP` \| `INSTALLMENT` \| `FULL` |
| `payment_at` | ISO 8601 | tidak | default: sekarang               |
| `note`       | string   | tidak | maks 1000                       |

Field lain (termasuk `payment_no`) ditolak validasi.

**Total dibagi dua jatah**: DP dibatasi `dp_amount` (pas sama boleh, dan `dp_amount` harus sudah diisi), sedangkan `INSTALLMENT` + `FULL` dibatasi jatah cicilan = `total_price` - `dp_amount`. Lihat [dp-amount](dp-amount.md) dan [payment](payment-overview.md).

```json
{ "paid": 300000, "type": "DP", "note": "transfer BCA" }
```

## Response 201

```json
{
  "data": {
    "payment": {
      "id": "uuid",
      "payment_no": "001",
      "payment_at": "2026-11-26T03:00:00.000Z",
      "paid": 300000,
      "type": "DP",
      "note": "transfer BCA"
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

## Error

| Status | Code                        | Keterangan                                                                                                                                                                                                                                |
| ------ | --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 400    | `PAYMENT_EXCEEDS_REMAINING` | `details: { remaining }` sisa yang masih boleh dibayar                                                                                                                                                                                    |
| 400    | `DP_EXCEEDS_LIMIT`          | (type `DP`) total DP melewati `dp_amount`. `details: { dp_amount, dp_paid, remaining_dp }` (`dp_paid` = DP yang sudah dibayar sebelum pembayaran ini)                                                                                     |
| 400    | `DP_AMOUNT_NOT_SET`         | (type `DP`) booking belum punya `dp_amount`; isi lewat `PATCH /api/bookings/:id`                                                                                                                                                          |
| 400    | `INSTALLMENT_EXCEEDS_LIMIT` | (type `INSTALLMENT` / `FULL`) total cicilan + pelunasan melewati `total_price` - `dp_amount`. `details: { installment_limit, installment_paid, remaining_installment }` (`installment_paid` = cicilan + pelunasan sebelum pembayaran ini) |
| 400    | pesan validasi              | field salah / tidak dikenal                                                                                                                                                                                                               |
| 404    | `BOOKING_NOT_FOUND`         |                                                                                                                                                                                                                                           |
