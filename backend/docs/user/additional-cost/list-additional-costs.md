# List Additional Costs

`GET /api/additional-costs`

Auth: Bearer token. Selalu boleh.

Daftar jenis biaya tambahan (master) milik user, urut nama. Tanpa paging.

## Request

Query:

| Param    | Tipe   | Wajib | Aturan        |
| -------- | ------ | ----- | ------------- |
| `search` | string | tidak | cocok ke nama |

## Response sukses

`200 OK`

```json
{
  "data": [
    { "id": "5e4d3c2b-1a0f-4e9d-8c7b-6a5f4e3d2c1b", "name": "Cetak foto" },
    {
      "id": "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d",
      "name": "Transport luar kota"
    }
  ]
}
```

## Error

| Status | Code           | Kapan             |
| ------ | -------------- | ----------------- |
| 400    | pesan validasi | Query nggak valid |

## Catatan frontend

- Master ini hanya daftar jenis (nama). Harganya diisi per booking saat menambahkan biaya ke booking.
