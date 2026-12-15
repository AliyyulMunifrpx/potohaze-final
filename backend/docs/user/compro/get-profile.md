# GET /api/company-profile

**Auth**: cookie. **Plan**: tidak dicek.


Compro milik user (draft + status tayang). **Belum punya compro = `{ "data": null }`** (bukan error).

```json
{ "data": {
  "id": "uuid",
  "slug": "studio-hann",   // slug akun (pengaturan bisnis), sama dengan alamat form booking; null = belum diisi
  "is_published": true,
  "published_at": "2026-11-26T08:00:00.000Z",
  "is_live": true,
  "locked": false,
  "has_unpublished_changes": false,
  "template": { "id": "uuid", "key": "minimalis", "name": "Minimalis", "schema_version": 1, "schema": { ... } },
  "content": { "theme": { ... }, "sections": { ... } },
  "assets": { "<id foto>": "https://.../compro-assets/<user>/<id>.png" }
} }
```

- `content` = draft; foto berupa id. `assets` = peta id → URL untuk foto yang dipakai di draft.
- `has_unpublished_changes`: `true` kalau draft beda dengan yang tayang, atau belum pernah dipublish.
- `template.schema` dipakai FE untuk membangun form editor.
- `locked`: `true` = template **draft** ini PRO dan akun bukan trial / PRO aktif. Edit dan publish ditolak (`403 PRO_REQUIRED`); tampilkan ajakan pindah ke template free atau perpanjang. Lihat [turun ke free](../overview.md#turun-ke-free-compro-template-pro-mati).
- `is_live`: halaman publik benar-benar tampil sekarang. `false` walau `is_published: true` berarti template yang tayang terkunci (publik 404 sampai akun PRO lagi, atau pindah ke template free lalu publish).
