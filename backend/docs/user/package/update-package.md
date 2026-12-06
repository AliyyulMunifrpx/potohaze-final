# Update Package

`PATCH /api/packages/:id`

Auth: Bearer token. Boleh untuk semua akun, termasuk free.

Ubah paket. Kirim hanya field yang berubah.

## Request

Path: `id` (uuid paket).

Body (JSON), minimal satu field:

| Field       | Tipe           | Aturan                                                                                                                                  |
| ----------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `name`      | string         | max 100                                                                                                                                 |
| `price`     | number         | rupiah bulat, 0–500.000.000                                                                                                             |
| `is_active` | boolean        | `false` = nggak bisa dipilih di booking baru                                                                                            |
| `tag`       | string \| null | label bebas, maks 30 karakter. `""` atau `null` = **lepas tag**. Tidak dikirim = tag tidak berubah. Lihat [Perilaku tag](#perilaku-tag) |
| `items`     | array          | **mengganti seluruh daftar item** (bentuk sama seperti [create](create-package.md)); array kosong menghapus semua item                  |

```json
{
  "price": 350000,
  "items": [{ "name": "Foto 25 lembar" }, { "name": "Soft file semua foto" }]
}
```

## Response sukses

`200 OK` — `{ "data": <Paket> }` (lihat [overview](../booking/overview.md#objek)).

## Perilaku

- Harga baru hanya berlaku untuk booking **berikutnya**. Booking lama tetap memakai snapshot harga saat dibuat.
- Kalau `items` dikirim, kirim daftar lengkap. `id` item berubah setiap penggantian.
- Tag cuma boleh dipegang **satu paket per user**. Mengirim `tag` berisi teks ke paket ini otomatis **mencopot** tag dari paket lain yang sedang bertag (satu transaksi, nggak ada error).
- Mengganti teks tag di paket yang sudah bertag cukup kirim teks baru.
- Mengubah `is_active` atau field lain nggak mempengaruhi tag; paket nonaktif tetap boleh bertag.

### Perilaku tag

Contoh: paket _Pro_ bertag `Best Seller`. `PATCH /api/packages/<id Premium>` dengan `{ "tag": "Recommended" }` membuat _Premium_ bertag `Recommended` dan _Pro_ menjadi `tag: null`. Untuk melepas: `{ "tag": null }`.

## Error

| Status | Code                   | Kapan                                                    |
| ------ | ---------------------- | -------------------------------------------------------- |
| 400    | pesan validasi         | Body kosong / nggak valid                                |
| 404    | `PACKAGE_NOT_FOUND`    | Paket nggak ada / bukan milik user                       |
| 409    | `PACKAGE_TAG_CONFLICT` | Dua permintaan memasang tag bersamaan; ulangi permintaan |
