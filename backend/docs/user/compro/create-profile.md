# POST /api/company-profile

**Auth**: cookie. **Plan**: tidak dicek (akun free juga boleh; hanya template PRO yang dibatasi, lihat [overview](../overview.md#template-free-dan-pro-pro_required)).


Buat compro (1 akun = 1). Belum tayang sampai publish.

**Slug tidak dikirim di sini.** Alamat publik adalah slug akun, diatur lewat [`PATCH /api/business`](../../business/update-business.md) dan dipakai bersama form booking publik. Mengirim `slug` di body ditolak (400). Membuat compro tanpa slug boleh; yang butuh slug adalah [publish](publish-profile.md).

## Body

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `template_id` | uuid | ya | template aktif |
| `content` | object | tidak | default `{}`; divalidasi longgar (lihat aturan draft di [template-schema.md](../template-schema.md)). Field ber-`default` terisi otomatis |

## Response 201

```json
{ "data": {
  "id": "uuid",
  "slug": "studio-hann",  // slug akun (pengaturan bisnis); null kalau belum diisi
  "is_published": false,
  "published_at": null,
  "has_unpublished_changes": true,
  "template": { "id": "uuid", "key": "minimalis", "name": "Minimalis", "pro_required": false, "schema_version": 1, "schema": { ... } },
  "content": { "theme": { ... }, "sections": { ... } },
  "assets": { "<id foto>": "https://.../compro-assets/<user>/<id>.png" }
} }
```

## Error

| Status | Code |
|---|---|
| 409 | `COMPANY_PROFILE_EXISTS` |
| 400 | `COMPANY_PROFILE_INVALID`, `CONTENT_TOO_LARGE`, `ASSET_NOT_FOUND` |
| 404 | `TEMPLATE_NOT_FOUND` |
| 403 | `PRO_REQUIRED` (template `pro_required` dan akun tidak punya trial / PRO aktif) |
