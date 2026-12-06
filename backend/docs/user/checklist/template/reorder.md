# PUT /api/checklist-template/order

**Auth**: cookie. **Plan**: TRIAL/ACTIVE (tulis).

Atur ulang urutan. Kirim **semua** id item template dari yang pertama sampai terakhir.

```json
{ "ids": ["uuid-c", "uuid-a", "uuid-b"] }
```

Response 200: daftar terbaru (bentuk sama dengan list), `order` 1..n.

Error: `400 CHECKLIST_ORDER_MISMATCH` (kurang, lebih, duplikat, atau id milik user lain), `403 PLAN_*`.
