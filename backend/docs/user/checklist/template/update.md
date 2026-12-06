# PATCH /api/checklist-template/:id

**Auth**: cookie. **Plan**: TRIAL/ACTIVE (tulis).

Ganti judul item template. Booking yang sudah ada tidak ikut berubah.

| Field | Tipe | Wajib |
|---|---|---|
| `title` | string 1–150 | ya |

Response 200: item terbaru `{ "id", "title", "order" }`.

Error: `404 CHECKLIST_ITEM_NOT_FOUND`, pesan validasi, `403 PLAN_*`.
