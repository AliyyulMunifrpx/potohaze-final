# POST /api/bookings/:id/checklist/apply-template

**Auth**: cookie. **Plan**: TRIAL/ACTIVE (tulis).

Tarik item template yang **belum ada** di booking ini. Tanpa body.

- Dicocokkan lewat judul, tanpa membedakan huruf besar / kecil ("Kamera" = "kamera").
- Tidak menghapus atau mengubah item yang sudah ada (termasuk yang sudah dicentang).
- Item baru ditaruh di urutan terakhir, belum tercentang.
- Aman dipanggil berulang (kedua kalinya `added: 0`). Item template yang pernah dihapus dari booking ini akan ditambahkan lagi.
- Berguna untuk booking yang dibuat sebelum template diubah, atau sebelum fitur checklist ada.

## Response 200

```json
{ "data": { "items": [ ... ], "summary": { "total": 6, "done": 1 }, "added": 2 } }
```

Error: `404 BOOKING_NOT_FOUND`, `400 CHECKLIST_LIMIT_REACHED` (hasil gabungan melebihi 100; tidak ada yang ditambahkan), `403 PLAN_*`.
