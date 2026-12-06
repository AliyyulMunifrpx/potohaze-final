# POST /api/bookings/:id/checklist

**Auth**: cookie. Hanya akun trial / PRO aktif yang boleh menambah item custom; akun free ditolak (`403 CHECKLIST_LIMIT_REACHED`, `limit: 0`).

Tambah item khusus booking ini (di urutan terakhir). Tidak mempengaruhi template atau booking lain.

| Field   | Tipe         | Wajib |
| ------- | ------------ | ----- |
| `title` | string 1–150 | ya    |

Response 201: seluruh checklist terbaru (`items` + `summary`, bentuk sama dengan [list](list.md)).

Error: `404 BOOKING_NOT_FOUND`, `403 CHECKLIST_LIMIT_REACHED` (`details: { resource: "booking_checklist_item", limit: 0, plan: "FREE" }`), `400 CHECKLIST_LIMIT_REACHED` (batas pengaman 100, `details.max`), pesan validasi.

Akun free tetap bisa mengubah, mengurutkan, mencentang, dan menghapus item yang sudah ada, serta memakai [apply-template](apply-template.md). Lihat [kuota plan](../../plan/quota.md).
