# GET /api/admin/collage-templates/:id

**Auth**: cookie, role `SUPER_ADMIN`.

Detail satu template (aktif atau nonaktif).

```json
{ "data": {
  "id": "uuid",
  "key": "wisuda-3",
  "name": "Wisuda 3 Foto",
  "description": "Satu foto besar dan dua foto kecil, dengan judul dan tanggal",
  "preview_url": "https://...",
  "pro_required": false,
  "fields": [ { "key": "title", "type": "text", "label": "Judul", "required": false, "max_length": 40, "default": "Wisuda 2026" } ],
  "layout": { "canvas": { "width": 1080, "height": 1350, "background": { "bind": "bg" } }, "elements": [ ... ] },
  "is_active": true,
  "sort_order": 0,
  "created_at": "...",
  "updated_at": "...",
  "photo_count": 3,
  "has_text": true
} }
```

`photo_count` (jumlah elemen `photo`) dan `has_text` (ada elemen `text`) diturunkan dari `layout`, tidak disimpan.

Error: `404 COLLAGE_TEMPLATE_NOT_FOUND`.
