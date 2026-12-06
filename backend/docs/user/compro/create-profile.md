# POST /api/company-profile

**Auth**: cookie. **Plan**: tidak dicek (akun free juga boleh; hanya template PRO yang dibatasi, lihat [overview](../overview.md#template-free-dan-pro-pro_required)).


Buat compro (1 akun = 1). Belum tayang sampai publish.

## Body

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `template_id` | uuid | ya | template aktif |
| `slug` | string | ya | huruf kecil / angka / `-`, 3–40, unik (di-lowercase otomatis) |
| `content` | object | tidak | default `{}`; divalidasi longgar (lihat aturan draft di [template-schema.md](../template-schema.md)). Field ber-`default` terisi otomatis |

## Response 201

```json
{ "data": {
  "id": "uuid",
  "slug": "studio-hann",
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
| 409 | `COMPANY_PROFILE_EXISTS`, `SLUG_TAKEN` |
| 400 | `SLUG_RESERVED`, `COMPANY_PROFILE_INVALID`, `CONTENT_TOO_LARGE`, `ASSET_NOT_FOUND` |
| 404 | `TEMPLATE_NOT_FOUND` |
| 403 | `PRO_REQUIRED` (template `pro_required` dan akun tidak punya trial / PRO aktif) |
