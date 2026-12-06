# PUT /api/modal-template/order

**Auth**: cookie. Semua akun boleh.

Atur ulang urutan template. `ids` harus berisi **semua** id template milik user, tepat sekali masing-masing, urutan baru = urutan array.

```json
{ "ids": ["uuid-2", "uuid-1", "uuid-3"] }
```

Response 200: `{ "data": [ { "id": "uuid-2", "name": "...", "amount": 0, "order": 1 }, ... ] }` (daftar terbaru).

Error: `400 MODAL_ORDER_MISMATCH` (id kurang / lebih / bukan milik user), pesan validasi (`ids` kosong / bukan uuid / dobel).
