# Create Additional Cost

`POST /api/additional-costs`

Auth: login (cookie). Tanpa cek plan: akun free juga boleh. Kuota: free maksimal **7** jenis biaya ([kuota plan](../plan/quota.md)).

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

Akun free yang punya lebih dari 5 jenis (misal turun dari PRO) tetap bisa melihat, mengubah nama, dan menghapusnya; hanya membuat yang baru yang ditolak sampai sisanya di bawah 5.

## Error

| Status | Code                            | Kapan                                                                                                   |
| ------ | ------------------------------- | ------------------------------------------------------------------------------------------------------- |
| 400    | pesan validasi                  | `name` kosong / terlalu panjang                                                                         |
| 403    | `ADDITIONAL_COST_LIMIT_REACHED` | Akun free sudah punya 7 jenis biaya. `details: { resource: "additional_cost", limit: 5, plan: "FREE" }` |
