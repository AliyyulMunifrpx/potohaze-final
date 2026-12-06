# Admin: Delete Chat Template

`DELETE /api/admin/chat-templates/:id`

Auth: Cookie sesi, SUPER_ADMIN.

Hapus template bawaan (hilang dari semua user). Kalau cuma mau menyembunyikan, pakai `PATCH` `is_active: false`.

## Request

Path: `id` (uuid).

## Response sukses

`200 OK` — `{ "data": "OK" }`

## Error

| Status | Code | Kapan |
| --- | --- | --- |
| 400 | pesan validasi | `id` bukan uuid |
| 404 | `CHAT_TEMPLATE_NOT_FOUND` | Nggak ada, atau milik user (bukan bawaan) |
| 401 | `UNAUTHORIZED` / `SESSION_EXPIRED` | Belum login / sesi habis |
| 403 | `FORBIDDEN` | Bukan SUPER_ADMIN |
