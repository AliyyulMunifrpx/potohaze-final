# Admin: Create Chat Template

`POST /api/admin/chat-templates`

Auth: Cookie sesi, SUPER_ADMIN.

Bikin template **bawaan**: langsung muncul untuk semua user (kalau `is_active` true), hanya baca di sisi user.

## Request

Body sama seperti [create user](create-chat-template.md): `kind`, `name`, `body`, `is_active` (default true), `sort_order`.

```json
{ "kind": "SEND_INVOICE", "name": "Kirim nota", "body": "{judul_nota} {no_nota}\nDibayar {dibayar}, {info_sisa}" }
```

## Response sukses

`201 Created` — `{ "data": <Template> }`

## Error

| Status | Code | Kapan |
| --- | --- | --- |
| 400 | pesan validasi | Body nggak valid |
| 400 | `CHAT_TEMPLATE_UNKNOWN_PLACEHOLDER` | Ada `{nama}` yang tidak dikenal |
| 401 | `UNAUTHORIZED` / `SESSION_EXPIRED` | Belum login / sesi habis |
| 403 | `FORBIDDEN` | Bukan SUPER_ADMIN |
