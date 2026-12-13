# POST /api/admin/collage-templates

**Auth**: cookie, role `SUPER_ADMIN`.

Buat template kolase. Langsung muncul di daftar user kalau `is_active`.

## Body

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `key` | string | ya | `^[a-z][a-z0-9-]{1,39}$`, unik, **tidak bisa diubah** nanti |
| `name` | string | ya | 1–100 |
| `description` | string | tidak | maks 1000 |
| `preview_url` | string | tidak | thumbnail statis (http/https), untuk daftar sebelum user memasukkan foto |
| `pro_required` | boolean | tidak | default `false`. `true` = khusus akun trial / PRO aktif |
| `fields` | array | tidak | default `[]`. Opsi yang bisa diubah user. Lihat [template-format.md](../template-format.md#fields-opsi-yang-bisa-diubah-user) |
| `layout` | object | ya | kanvas + elemen. Lihat [template-format.md](../template-format.md#layoutcanvas) |
| `is_active` | boolean | tidak | default `true` |
| `sort_order` | integer | tidak | default 0; kecil tampil duluan |

Contoh lengkap: [example-template-wisuda.json](../example-template-wisuda.json) (dengan teks) dan [example-template-grid-polos.json](../example-template-grid-polos.json) (tanpa teks, `pro_required: true`).

## Response 201

Objek template seperti [detail](get-template.md). Elemen `image` membawa `url` (diisi server). `fields` dan `layout` sudah **dinormalisasi** (nilai bawaan terisi eksplisit).

## Error

| Status | Code |
|---|---|
| 409 | `COLLAGE_TEMPLATE_KEY_TAKEN` |
| 400 | `COLLAGE_ASSET_NOT_FOUND` (`details: { ids }`, elemen `image` menunjuk asset yang tidak ada) |
| 400 | `COLLAGE_TEMPLATE_INVALID` (`details: { path, reason }`, mis. `{ "path": "layout.elements[3].value", "reason": "bind \"x\" does not match any key in fields" }`) |
| 400 | pesan validasi (key, name, pro_required, dst) |
