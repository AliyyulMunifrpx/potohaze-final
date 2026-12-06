# DELETE /api/bookings/:id/payments/:paymentId

Hapus pembayaran (misalnya salah input). Sisa tagihan otomatis bertambah lagi.

Nomor `payment_no` yang dihapus tidak dipakai ulang kecuali yang terakhir (nomor baru = nomor tertinggi yang ada + 1).

**Auth**: cookie. Semua akun boleh.

## Response 200

```json
{ "data": { "summary": { "total_price": 1000000, "paid": 0, "remaining": 1000000, "remaining_dp": 300000, "remaining_installment": 700000 } } }
```

## Error

| Status | Code |
|---|---|
| 404 | `BOOKING_NOT_FOUND` |
| 404 | `PAYMENT_NOT_FOUND` |
