# Delete Chat Template

`DELETE /api/chat-templates/:id`

Auth: Cookie sesi (login). Semua akun boleh (nggak butuh trial / PRO), walau jumlah template melebihi kuota plan.

Hapus template milik user.

## Request

Path: `id` (uuid template).

## Response sukses

`200 OK` — `{ "data": "OK" }`

## Error

| Status | Code                      | Kapan                              |
| ------ | ------------------------- | ---------------------------------- |
| 400    | pesan validasi            | `id` bukan uuid                    |
| 403    | `CHAT_TEMPLATE_READONLY`  | Template bawaan nggak bisa dihapus |
| 404    | `CHAT_TEMPLATE_NOT_FOUND` | Nggak ada / milik user lain        |
