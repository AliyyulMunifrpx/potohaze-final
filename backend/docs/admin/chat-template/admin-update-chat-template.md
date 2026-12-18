# Admin: Update Chat Template

`PATCH /api/admin/chat-templates/:id`

Auth: Cookie sesi, SUPER_ADMIN.

Ubah template bawaan. Perubahan langsung terlihat oleh semua user. `is_active: false` menyembunyikannya dari user.

## Request

Path: `id`. Body: minimal satu dari `kind`, `name`, `body`, `is_active`, `sort_order` (lihat [update user](update-chat-template.md)).

## Response sukses

`200 OK` — `{ "data": <Template> }`

## Error

| Status | Code | Kapan |
| --- | --- | --- |
| 400 | pesan validasi | Body kosong / nggak valid |
| 400 | `CHAT_TEMPLATE_UNKNOWN_PLACEHOLDER` | Ada `{nama}` yang tidak dikenal |
| 404 | `CHAT_TEMPLATE_NOT_FOUND` | Nggak ada, atau milik user (bukan bawaan) |
| 401 | `UNAUTHORIZED` / `SESSION_EXPIRED` | Belum login / sesi habis |
| 403 | `FORBIDDEN` | Bukan SUPER_ADMIN |
