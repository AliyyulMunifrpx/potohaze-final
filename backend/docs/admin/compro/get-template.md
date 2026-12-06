# GET /api/admin/compro-templates/:id

**Auth**: cookie, role `SUPER_ADMIN`.


Detail satu template.

```json
{ "data": {
  "id": "uuid",
  "key": "minimalis",
  "name": "Minimalis",
  "description": "Bersih, banyak ruang kosong",
  "preview_url": "https://...",
  "pro_required": false,
  "schema": { "theme": [ ... ], "sections": [ ... ] },
  "schema_version": 1,
  "is_active": true,
  "sort_order": 0,
  "created_at": "...",
  "updated_at": "...",
  "profiles_using": 3
} }
```

Error: `404 TEMPLATE_NOT_FOUND`.
