# GET /api/help/:key

**Auth**: cookie (semua user yang login, tanpa batas plan).

Isi satu halaman bantuan aktif.

```json
{ "data": { "key": "dashboard", "title": "Dashboard", "updated_at": "2026-12-11T...",
  "blocks": [ { "type": "paragraph", "text": "..." }, { "type": "image", "asset": "uuid", "caption": null, "alt": null, "url": "https://.../help-assets/assets/<uuid>.png" } ] } }
```

Format blok: [block-format.md](../block-format.md).

## Error

| Status | Code |
|---|---|
| 404 | `HELP_PAGE_NOT_FOUND` (tidak ada atau `is_active: false`) |
| 400 | pesan validasi (key tidak valid) |
