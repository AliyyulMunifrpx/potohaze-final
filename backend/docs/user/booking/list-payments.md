# GET /api/bookings/:id/payments

Daftar pembayaran satu booking + ringkasan tagihan. Urut `payment_at` lalu `payment_no` (naik). Tidak dipaginasi.

**Auth**: cookie. **Plan**: tidak dicek (read-only boleh).

## Response 200

```json
{
  "data": {
    "payments": [
      {
        "id": "uuid",
        "payment_no": "001",
        "payment_at": "2026-11-20T03:00:00.000Z",
        "paid": 300000,
        "type": "DP",
        "note": null
      },
      {
        "id": "uuid",
        "payment_no": "002",
        "payment_at": "2026-11-26T03:00:00.000Z",
        "paid": 200000,
        "type": "INSTALLMENT",
        "note": "cicilan 1"
      }
    ],
    "summary": {
      "total_price": 1000000,
      "paid": 500000,
      "remaining": 500000,
      "remaining_dp": 0,
      "remaining_installment": 500000
    }
  }
}
```

`summary.remaining` = sisa total (DP + cicilan), `remaining_dp` = `dp_amount` dikurangi pembayaran bertipe DP (0 kalau `dp_amount` belum diisi), `remaining_installment` = sisanya. Lihat [payment](payment-overview.md#sisa-tagihan).

## Error

| Status | Code                               |
| ------ | ---------------------------------- |
| 404    | `BOOKING_NOT_FOUND`                |
| 401    | `UNAUTHORIZED` / `SESSION_EXPIRED` |
