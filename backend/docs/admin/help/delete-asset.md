# DELETE /api/admin/help/assets/:id

**Auth**: cookie, role `SUPER_ADMIN`.

Hapus gambar dari perpustakaan dan dari storage. Gambar yang **masih dipakai halaman bantuan** ditolak (database juga menjaga ini dengan foreign key), jadi tidak pernah ada halaman dengan gambar rusak. Ganti / hapus blok `image`-nya dulu lewat [`PATCH`](update-page.md), atau hapus halamannya.

Response 200: `{ "data": "OK" }`. Dihapus dari database dulu, baru dari storage; kalau storage gagal, request tetap 200.

## Error

| Status | Code |
|---|---|
| 404 | `HELP_ASSET_NOT_FOUND` |
| 409 | `HELP_ASSET_IN_USE` (`details: { pages: [{ id, key, title }] }`) |
| 400 | pesan validasi (id bukan uuid) |
