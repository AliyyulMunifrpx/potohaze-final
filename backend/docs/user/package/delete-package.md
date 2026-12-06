# Delete Package

`DELETE /api/packages/:id`

Auth: Bearer token. Boleh untuk semua akun, termasuk free (supaya akun free bisa mengosongkan slot paketnya).

Hapus paket beserta item-nya. Booking yang pernah memakai paket ini **tetap utuh**: `package_name` dan `package_price` tersimpan, hanya `package_id`-nya jadi `null`.

## Request

Path: `id` (uuid paket).

## Response sukses

`200 OK`

```json
{ "data": "OK" }
```

## Error

| Status | Code                | Kapan                              |
| ------ | ------------------- | ---------------------------------- |
| 400    | pesan validasi      | `id` bukan uuid                    |
| 404    | `PACKAGE_NOT_FOUND` | Paket nggak ada / bukan milik user |

## Catatan frontend

- Kalau cuma mau menyembunyikan paket dari pilihan, lebih aman `PATCH` `is_active: false` daripada menghapus.
