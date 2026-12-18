# POST /api/workflows

Tambah tahap template di urutan terakhir. Booking yang masih berjalan (bukan `CANCELLED` / `COMPLETED`) otomatis dapat tahap ini (deadline kosong), diletakkan **paling akhir di booking itu**, setelah tahap custom yang ada. Booking `COMPLETED` tetap `COMPLETED` dan tidak ikut mendapat tahap baru.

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
| 400 | `WORKFLOW_LIMIT_REACHED` (`details.max` = 30) |
| 400 | pesan validasi |
| 403 | `PLAN_NOT_SELECTED` / `TRIAL_EXPIRED` / `PLAN_EXPIRED` |
