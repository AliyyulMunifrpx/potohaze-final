# PATCH /api/bookings/:id/checklist/:itemId

**Auth**: cookie. **Plan**: TRIAL/ACTIVE (tulis).

Centang / batal centang dan/atau ganti judul. Kirim hanya field yang berubah (minimal satu).

| Field | Tipe | Keterangan |
|---|---|---|
| `is_done` | boolean | `true` mencatat `done_at` (sekali; mencentang ulang tidak menggeser waktunya), `false` mengosongkan `done_at` |
| `title` | string 1–150 | |

Response 200: satu item `{ "id", "title", "order", "is_done", "done_at" }`. Ringkasan progres dihitung FE dari daftar yang sudah dimiliki, atau ambil ulang lewat [list](list.md).

Error: `404 BOOKING_NOT_FOUND`, `404 CHECKLIST_ITEM_NOT_FOUND`, pesan validasi, `403 PLAN_*`.

Tips FE: update centang secara optimistic, kirim PATCH, kalau error kembalikan.
