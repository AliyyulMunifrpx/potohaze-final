# POST /api/modal-template

**Auth**: cookie. Semua akun boleh; akun free maksimal **7 item template** (trial / PRO tanpa batas).

Tambah item di urutan terakhir. Hanya mempengaruhi booking yang dibuat **setelah** ini (booking lama: pakai [apply-template](../booking/apply-template.md)).

| Field    | Tipe                           | Wajib              |
| -------- | ------------------------------ | ------------------ |
| `name`   | string 1–150 (di-trim)         | ya                 |
| `amount` | integer 0–500.000.000 (rupiah) | tidak, default `0` |

Response 201: `{ "data": { "id": "uuid", "name": "Sewa kostum", "amount": 100000, "order": 3 } }`

Error: `403 MODAL_LIMIT_REACHED` (kuota plan, `details: { resource: "modal_template", limit: 7, plan: "FREE" }`), `400 MODAL_LIMIT_REACHED` (batas pengaman 100, `details.max`), pesan validasi.

Kalau plan turun dan template melebihi 7, yang ada tetap bisa dilihat, diubah, diurutkan, dan dihapus; menambah baru ditolak sampai jumlahnya di bawah 7. Lihat [kuota plan](../../plan/quota.md).
