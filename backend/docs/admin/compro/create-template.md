# POST /api/admin/compro-templates

**Auth**: cookie, role `SUPER_ADMIN`.


Buat template baru. Setelah ini template langsung muncul di pilihan user (kalau `is_active`). Pastikan komponen FE untuk `key` sudah ada.

## Body

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `key` | string | ya | `^[a-z][a-z0-9-]{1,39}$`, unik, **tidak bisa diubah** nanti |
| `name` | string | ya | 1–100 |
| `description` | string | tidak | maks 1000 |
| `preview_url` | string | tidak | gambar pratinjau (http/https) |
| `pro_required` | boolean | tidak | default `false`. `true` = template khusus akun trial / PRO aktif. Lihat [overview](../overview.md#template-free-dan-pro-pro_required) |
| `schema` | object | ya | lihat [template-schema.md](../template-schema.md) |
| `is_active` | boolean | tidak | default `true` |
| `sort_order` | integer | tidak | default 0; kecil tampil duluan |

Contoh `schema`: [example-template-minimalis.json](../example-template-minimalis.json).

## Response 201

Objek template (seperti detail), `profiles_using: 0`.

## Error

| Status | Code |
|---|---|
| 409 | `TEMPLATE_KEY_TAKEN` |
| 400 | `TEMPLATE_SCHEMA_INVALID` (`details: { path, reason }`) |
| 400 | pesan validasi (field umum) |
