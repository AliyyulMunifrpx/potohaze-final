# POST /api/workflows

Tambah tahap di urutan terakhir. Booking yang masih berjalan (`INQUIRY`, `PENDING_DP`, `CONFIRMED`) otomatis dapat tahap ini (deadline kosong). Booking `CANCELLED` dan `COMPLETED` **tidak** ditambah: sudah dibatalkan / selesai, dan booking `COMPLETED` tidak dibuka lagi.

## Body

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `name` | string | ya | 1 – 100 karakter (di-trim) |

## Response 201

```json
{ "data": { "id": "uuid", "name": "Cetak", "order": 3 } }
```

## Error

| Status | Code |
|---|---|
| 403 | `WORKFLOW_LIMIT_REACHED`: akun free sudah punya 5 tahap. `details: { resource: "workflow", limit: 5, plan: "FREE" }` |
| 400 | `WORKFLOW_LIMIT_REACHED`: batas pengaman semua plan. `details: { max: 30 }` |
| 400 | pesan validasi |

Akun free tidak dicek plan-nya lagi (boleh menulis). Tahap yang sudah ada (misal setelah turun dari PRO) tetap bisa diubah, diurutkan, dan dihapus; hanya membuat tahap baru yang ditolak. Lihat [kuota plan](../plan/quota.md).
