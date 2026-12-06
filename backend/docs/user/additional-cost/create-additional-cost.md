# Create Additional Cost

`POST /api/additional-costs`

Auth: Bearer token. Butuh trial / PRO aktif.

Bikin jenis biaya tambahan baru (mis. "Cetak foto", "Transport luar kota").

## Request

Body (JSON):

| Field  | Tipe   | Wajib | Aturan  |
| ------ | ------ | ----- | ------- |
| `name` | string | ya    | max 100 |

```json
{ "name": "Cetak foto" }
```

## Response sukses

`201 Created`

```json
{
  "data": { "id": "5e4d3c2b-1a0f-4e9d-8c7b-6a5f4e3d2c1b", "name": "Cetak foto" }
}
```

## Error

| Status | Code                                                   | Kapan                           |
| ------ | ------------------------------------------------------ | ------------------------------- |
| 400    | pesan validasi                                         | `name` kosong / terlalu panjang |
| 403    | `PLAN_NOT_SELECTED` / `TRIAL_EXPIRED` / `PLAN_EXPIRED` | Akun nggak boleh menulis        |
