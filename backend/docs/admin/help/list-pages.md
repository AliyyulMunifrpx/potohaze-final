# GET /api/admin/help/pages

**Auth**: cookie, role `SUPER_ADMIN`.

Semua halaman bantuan (aktif dan nonaktif), urut `sort_order` lalu `title`. Daftar **tidak membawa `blocks`** (ringan), hanya `block_count`; isi lewat [detail](get-page.md).

```json
{ "data": [ { "id": "uuid", "key": "dashboard", "title": "Dashboard", "is_active": true, "sort_order": 0, "block_count": 5, "created_at": "...", "updated_at": "..." } ] }
```
