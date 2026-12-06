# DELETE /api/company-profile/assets/:id

**Auth**: cookie. **Plan**: tidak dicek (akun free juga boleh; hanya template PRO yang dibatasi, lihat [overview](../overview.md#template-free-dan-pro-pro_required)).


Hapus foto (file di storage ikut terhapus). Foto yang masih dipakai di draft **atau** di versi yang tayang ditolak; ganti dulu di compro, dan kalau masih tayang, publish ulang.

Response 200: `{ "data": "OK" }`.

| Status | Code |
|---|---|
| 404 | `ASSET_NOT_FOUND` |
| 409 | `ASSET_IN_USE` (`details: { in_draft, in_published }`) |
| 502 | `STORAGE_ERROR` |
