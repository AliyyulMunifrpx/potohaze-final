# List Packages

`GET /api/packages`

Auth: Bearer token. Selalu boleh.

Daftar paket milik user beserta item-nya, urut nama. Tanpa paging. Maksimal satu paket di daftar yang punya `tag` non-null. Batas jumlah paket: free 1, trial/PRO 15 (lihat [create](create-package.md#batas-jumlah-paket)).

## Request

Query:

| Param       | Tipe    | Wajib | Aturan              |
| ----------- | ------- | ----- | ------------------- |
| `search`    | string  | tidak | cocok ke nama paket |
| `is_active` | boolean | tidak | `true` / `false`    |

Contoh: `GET /api/packages?is_active=true` (untuk dropdown di form booking).

## Response sukses

`200 OK`

```json
{ "data": [{ "...": "Paket, lihat overview" }] }
```

Bentuk item: [overview](../booking/overview.md#objek) (Paket).

## Error

| Status | Code           | Kapan             |
| ------ | -------------- | ----------------- |
| 400    | pesan validasi | Query nggak valid |
