# PUT /api/bookings/:id/checklist/order

**Auth**: cookie. **Plan**: TRIAL/ACTIVE (tulis).

Atur ulang urutan checklist booking. Kirim **semua** id item booking ini.

```json
{ "ids": ["uuid-c", "uuid-a", "uuid-b"] }
```

Response 200: seluruh checklist terbaru (`items` + `summary`).

Error: `404 BOOKING_NOT_FOUND`, `400 CHECKLIST_ORDER_MISMATCH`, `403 PLAN_*`.
