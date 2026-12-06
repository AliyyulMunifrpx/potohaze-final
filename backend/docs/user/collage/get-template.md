# GET /api/collage-templates/:id

**Auth**: cookie. **Plan**: tidak dicek.

Satu template aktif, bentuknya sama dengan satu item di [daftar](list-templates.md) (termasuk `locked`, `layout`, `fields`).

Error: `404 COLLAGE_TEMPLATE_NOT_FOUND` (tidak ada atau nonaktif), `400` kalau `:id` bukan uuid.
