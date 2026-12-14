# DELETE /api/admin/help/pages/:id

**Auth**: cookie, role `SUPER_ADMIN`.

Hapus halaman bantuan. Tidak ada data user yang menempel, jadi langsung terhapus; gambarnya tetap ada di perpustakaan dan bisa dipakai halaman lain. Kalau hanya mau menyembunyikan tombol "?", pakai [`PATCH` dengan `is_active: false`](update-page.md).

Response 200: `{ "data": "OK" }`. Error: `404 HELP_PAGE_NOT_FOUND`.
