# Update Additional Cost

`PATCH /api/additional-costs/:id`

Auth: login (cookie). Tanpa cek plan: akun free juga boleh.

Ganti nama jenis biaya tambahan. **Hanya berlaku untuk booking yang dibuat / ditambah biaya setelah ini.** Booking yang sudah memakai jenis ini tetap bernama lama (nama disalin ke booking saat biaya dicatat), termasuk di invoice.

## Request

Path: `id` (uuid jenis biaya).

Body (JSON):

| Field | Tipe | Wajib | Aturan |
| --- | --- | --- | --- |
| `name` | string | ya | max 100 |

```json
{ "name": "Cetak foto 4R" }
```

## Response sukses

`200 OK`

```json
{ "data": { "id": "5e4d3c2b-1a0f-4e9d-8c7b-6a5f4e3d2c1b", "name": "Cetak foto 4R" } }
```

## Error

| Status | Code | Kapan |
| --- | --- | --- |
| 400 | pesan validasi | `id` bukan uuid / `name` nggak valid |
| 404 | `ADDITIONAL_COST_NOT_FOUND` | Jenis biaya nggak ada / bukan milik user |

## Catatan

- Di laporan keuangan (`breakdown.additional_costs`) satu jenis tetap satu baris dengan **nama terbaru**, jadi riwayat sebelum ganti nama ikut tergabung.
