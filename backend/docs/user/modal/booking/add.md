# POST /api/bookings/:id/modal

**Auth**: cookie. Hanya akun trial / PRO aktif yang boleh menambah item custom; akun free ditolak (`403 MODAL_LIMIT_REACHED`, `limit: 0`).

Tambah item khusus booking ini (di urutan terakhir). Tidak mempengaruhi template atau booking lain. **Nominal nggak dibatasi terhadap harga booking**, jadi kerugian bisa dicatat.

| Field    | Tipe                  | Wajib |
| -------- | --------------------- | ----- |
| `name`   | string 1–150          | ya    |
| `amount` | integer 0–500.000.000 | ya    |

Response 201: seluruh modal terbaru (`items` + `summary`, bentuk sama dengan [list](list.md)).

Error: `404 BOOKING_NOT_FOUND`, `403 MODAL_LIMIT_REACHED` (`details: { resource: "booking_modal_item", limit: 0, plan: "FREE" }`), `400 MODAL_LIMIT_REACHED` (batas pengaman 100, `details.max`), pesan validasi.

Akun free tetap bisa mengubah, mengurutkan, dan menghapus item yang sudah ada, serta memakai [apply-template](apply-template.md). Lihat [kuota plan](../../plan/quota.md).
