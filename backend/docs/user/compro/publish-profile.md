# POST /api/company-profile/publish

**Auth**: cookie. **Plan**: tidak dicek (akun free juga boleh; hanya template PRO yang dibatasi, lihat [overview](../overview.md#template-free-dan-pro-pro_required)).


Validasi draft secara **ketat** (field wajib harus terisi), lalu salin ke versi yang tayang. Tanpa body. Boleh dipanggil berulang untuk memperbarui halaman publik.

Key di draft yang sudah nggak ada di schema (field dihapus super admin) dibuang otomatis.

## Response 200

Objek compro dengan `is_published: true`, `has_unpublished_changes: false`.

## Error

| Status | Code |
|---|---|
| 400 | `PUBLIC_SLUG_REQUIRED`: akun belum punya slug, isi dulu lewat [`PATCH /api/business`](../../business/update-business.md) (`slug`). Dicek sebelum isi draft |
| 400 | `COMPANY_PROFILE_INCOMPLETE`: `details.errors[] = { path, type, limit? }`, mis. `{ "path": "sections.hero.title", "type": "any.required" }`. Tampilkan di field terkait |
| 403 | `PRO_REQUIRED`: template compro ini PRO dan akun bukan trial / PRO aktif. Pindah ke template free dulu ([`PATCH`](update-profile.md)) |
| 404 | `COMPANY_PROFILE_NOT_FOUND` |
