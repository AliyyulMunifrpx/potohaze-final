# POST /api/workflows

Tambah tahap di urutan terakhir. Booking yang sudah ada otomatis dapat tahap ini (deadline kosong).

## Body

| Field  | Tipe   | Wajib | Keterangan                 |
| ------ | ------ | ----- | -------------------------- |
| `name` | string | ya    | 1 – 100 karakter (di-trim) |

## Response 201

```json
{ "data": { "id": "uuid", "name": "Cetak", "order": 3 } }
```

## Error

| Status | Code                                                   |
| ------ | ------------------------------------------------------ |
| 400    | `WORKFLOW_LIMIT_REACHED` (`details.max` = 30)          |
| 400    | pesan validasi                                         |
| 403    | `PLAN_NOT_SELECTED` / `TRIAL_EXPIRED` / `PLAN_EXPIRED` |
