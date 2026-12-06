# Get Package

`GET /api/packages/:id`

Auth: Bearer token. Selalu boleh.

Detail satu paket beserta item-nya.

## Request

Path: `id` (uuid paket).

## Response sukses

`200 OK` — `{ "data": <Paket> }` (lihat [overview](../booking/overview.md#objek)).

## Error

| Status | Code                | Kapan                              |
| ------ | ------------------- | ---------------------------------- |
| 400    | pesan validasi      | `id` bukan uuid                    |
| 404    | `PACKAGE_NOT_FOUND` | Paket nggak ada / bukan milik user |
