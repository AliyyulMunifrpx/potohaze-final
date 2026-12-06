# GET /api/company-profile

**Auth**: cookie. **Plan**: tidak dicek.


Compro milik user (draft + status tayang). **Belum punya compro = `{ "data": null }`** (bukan error).

```json
{ "data": {
  "id": "uuid",
  "slug": "studio-hann",
  "is_published": true,
  "published_at": "2026-11-26T08:00:00.000Z",
  "has_unpublished_changes": false,
  "template": { "id": "uuid", "key": "minimalis", "name": "Minimalis", "schema_version": 1, "schema": { ... } },
  "content": { "theme": { ... }, "sections": { ... } },
  "assets": { "<id foto>": "https://.../compro-assets/<user>/<id>.png" }
} }
```

- `content` = draft; foto berupa id. `assets` = peta id → URL untuk foto yang dipakai di draft.
- `has_unpublished_changes`: `true` kalau draft beda dengan yang tayang, atau belum pernah dipublish.
- `template.schema` dipakai FE untuk membangun form editor.
