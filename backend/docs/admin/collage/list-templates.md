# GET /api/admin/collage-templates

**Auth**: cookie, role `SUPER_ADMIN`.

Semua template (aktif dan nonaktif), urut `sort_order` lalu `name`. Tiap item sama dengan [detail](get-template.md), termasuk `fields`, `layout`, `photo_count`, `has_text`.

```json
{ "data": [ { "id": "uuid", "key": "wisuda-3", "name": "Wisuda 3 Foto", "pro_required": false, "fields": [ ... ], "layout": { ... }, "is_active": true, "sort_order": 0, "photo_count": 3, "has_text": true } ] }
```
