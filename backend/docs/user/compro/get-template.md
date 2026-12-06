# GET /api/company-profile/templates/:id

**Auth**: cookie. **Plan**: tidak dicek.


Detail template aktif beserta `schema` (untuk pratinjau form sebelum memilih).

```json
{ "data": { "id": "uuid", "key": "minimalis", "name": "Minimalis", "pro_required": false, "locked": false, "schema_version": 1, "schema": { "theme": [ ... ], "sections": [ ... ] } } }
```

`locked` dijelaskan di [list-templates.md](list-templates.md). Template terkunci tetap mengembalikan `schema` lengkap.

Error: `404 TEMPLATE_NOT_FOUND` (nggak ada atau nonaktif).
