# DELETE /api/admin/collage-assets/:id

**Auth**: cookie, role `SUPER_ADMIN`.

Hapus gambar dari perpustakaan dan dari storage. Gambar yang **masih dipakai template** ditolak (database juga menjaga ini dengan foreign key), jadi tidak pernah ada template dengan gambar rusak. Ganti / hapus elemen `image`-nya dulu lewat [`PATCH` template](update-template.md), atau hapus templatenya.

Response 200: `{ "data": "OK" }`. Dihapus dari database dulu, baru dari storage; kalau storage gagal, request tetap 200 (file yatim tidak terlihat siapa pun).

## Error

| Status | Code |
|---|---|
| 404 | `COLLAGE_ASSET_NOT_FOUND` |
| 409 | `COLLAGE_ASSET_IN_USE` (`details: { templates: [{ id, key, name }] }`) |
| 400 | pesan validasi (id bukan uuid) |
