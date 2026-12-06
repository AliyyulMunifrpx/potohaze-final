# GET /api/admin/compro-templates

**Auth**: cookie, role `SUPER_ADMIN`.


Semua template (aktif dan nonaktif), urut `sort_order` lalu `name`. Setiap item sama dengan detail (termasuk `schema`); `profiles_using` = jumlah compro (draft) yang memakai template itu.

```json
{ "data": [ { "id": "uuid", "key": "minimalis", "name": "Minimalis", "pro_required": false, "schema": { ... }, "schema_version": 1, "is_active": true, "sort_order": 0, "profiles_using": 3 } ] }
```
