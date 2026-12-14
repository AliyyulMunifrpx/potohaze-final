# GET /api/admin/help/assets

**Auth**: cookie, role `SUPER_ADMIN`.

Semua gambar di perpustakaan, terbaru dulu.

```json
{ "data": [ { "id": "uuid", "name": "Tombol tambah booking", "url": "https://.../assets/<uuid>.png", "mime": "image/png", "size": 48213, "used_by": 2, "created_at": "..." } ] }
```

`used_by` = jumlah **halaman bantuan** yang memakai gambar ini (bukan jumlah blok). Gambar dengan `used_by > 0` tidak bisa dihapus.
