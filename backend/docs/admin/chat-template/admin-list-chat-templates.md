# Admin: List Chat Templates

`GET /api/admin/chat-templates`

Auth: Cookie sesi, SUPER_ADMIN.

Template **bawaan** (yang muncul untuk semua user), termasuk yang nonaktif. Template milik user nggak terlihat dari sini.

## Request

Query: `kind` (opsional, jenis template).

## Response sukses

`200 OK` — `{ "data": [<Template>, ...] }` (`source` selalu `SYSTEM`; lihat [overview](overview.md#objek-template)).

## Error

| Status | Code | Kapan |
| --- | --- | --- |
| 400 | pesan validasi | `kind` nggak valid |
| 401 | `UNAUTHORIZED` / `SESSION_EXPIRED` | Belum login / sesi habis |
| 403 | `FORBIDDEN` | Bukan SUPER_ADMIN |
