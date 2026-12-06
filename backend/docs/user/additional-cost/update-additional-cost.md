# Update Additional Cost

`PATCH /api/additional-costs/:id`

Auth: Bearer token. Butuh trial / PRO aktif.

Ganti nama jenis biaya tambahan. Nama di booking lama ikut berubah karena nama diambil dari master (harga per booking tidak berubah).

## Request

Path: `id` (uuid jenis biaya).

Body (JSON):

| Field  | Tipe   | Wajib | Aturan  |
| ------ | ------ | ----- | ------- |
| `name` | string | ya    | max 100 |

```json
{ "name": "Cetak foto 4R" }
```

## Response sukses

`200 OK`

```json
{
  "data": {
    "id": "5e4d3c2b-1a0f-4e9d-8c7b-6a5f4e3d2c1b",
    "name": "Cetak foto 4R"
  }
}
```

## Error

| Status | Code                                                   | Kapan                                    |
| ------ | ------------------------------------------------------ | ---------------------------------------- |
| 400    | pesan validasi                                         | `id` bukan uuid / `name` nggak valid     |
| 404    | `ADDITIONAL_COST_NOT_FOUND`                            | Jenis biaya nggak ada / bukan milik user |
| 403    | `PLAN_NOT_SELECTED` / `TRIAL_EXPIRED` / `PLAN_EXPIRED` | Akun nggak boleh menulis                 |
