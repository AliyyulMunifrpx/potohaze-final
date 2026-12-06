# PUT /api/bookings/:id/modal/order

**Auth**: cookie. Semua akun boleh.

Atur ulang urutan modal booking. `ids` harus berisi **semua** id item booking itu, tepat sekali masing-masing.

```json
{ "ids": ["uuid-2", "uuid-1"] }
```

Response 200: seluruh modal terbaru (`items` + `summary`).

Error: `404 BOOKING_NOT_FOUND`, `400 MODAL_ORDER_MISMATCH`, pesan validasi.
