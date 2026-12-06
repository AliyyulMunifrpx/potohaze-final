# GET /api/company-profile/templates

**Auth**: cookie. **Plan**: tidak dicek.


Template yang aktif, untuk pemilih template. Tanpa `schema` (ringan); ambil lengkapnya lewat detail.

- `pro_required`: template ini khusus akun trial / PRO aktif.
- `locked`: `true` kalau `pro_required` **dan** akun ini tidak punya trial / PRO aktif (trial berjalan dan PRO dianggap setara; akun expired, belum memilih plan, juga ditolak). Pakai untuk menampilkan gembok. Super admin tidak pernah `locked`.
- Template yang `locked` tetap ada di daftar (tidak disembunyikan), dan detailnya tetap bisa dibuka untuk pratinjau.

```json
{ "data": [ { "id": "uuid", "key": "minimalis", "name": "Minimalis", "description": "...", "preview_url": "https://...", "pro_required": true, "locked": false } ] }
```
