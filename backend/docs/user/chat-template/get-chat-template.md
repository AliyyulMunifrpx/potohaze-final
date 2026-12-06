# Get Chat Template

`GET /api/chat-templates/:id`

Auth: Cookie sesi (login). Selalu boleh.

Detail satu template (milik user atau bawaan yang aktif).

## Request

Path: `id` (uuid template).

## Response sukses

`200 OK` — `{ "data": <Template> }` (lihat [overview](overview.md#objek-template)).

## Error

| Status | Code                      | Kapan                                         |
| ------ | ------------------------- | --------------------------------------------- |
| 400    | pesan validasi            | `id` bukan uuid                               |
| 404    | `CHAT_TEMPLATE_NOT_FOUND` | Nggak ada / milik user lain / bawaan nonaktif |
