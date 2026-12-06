# DELETE /api/admin/collage-templates/:id

**Auth**: cookie, role `SUPER_ADMIN`.

Hapus template. Tidak ada data user yang menempel ke template (kolase tidak disimpan di server), jadi bisa langsung dihapus. Kalau hanya mau menyembunyikan, pakai [`PATCH` dengan `is_active: false`](update-template.md).

Response 200: `{ "data": "OK" }`. Error: `404 COLLAGE_TEMPLATE_NOT_FOUND`.
