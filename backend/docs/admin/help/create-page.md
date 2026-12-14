# POST /api/admin/help/pages

**Auth**: cookie, role `SUPER_ADMIN`.

Buat halaman bantuan. Kalau `is_active`, langsung muncul di `GET /api/help`.

## Body

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `key` | string | ya | `^[a-z][a-z0-9-]{1,59}$`, unik, **tidak bisa diubah**. Harus sama dengan key yang dipakai FE di halaman itu |
| `title` | string | ya | 1–100 |
| `blocks` | array | ya | 1–100 blok, lihat [block-format.md](../block-format.md) |
| `is_active` | boolean | tidak | default `true` |
| `sort_order` | integer | tidak | default 0 (0–10000), kecil tampil duluan di daftar |

## Response 201

Objek halaman seperti [detail](get-page.md); `blocks` sudah dinormalisasi.

## Error

| Status | Code |
|---|---|
| 409 | `HELP_PAGE_KEY_TAKEN` |
| 400 | `HELP_BLOCKS_INVALID` (`details: { path, reason }`) |
| 400 | `HELP_ASSET_NOT_FOUND` (`details: { ids }`, blok `image` menunjuk gambar yang tidak ada) |
| 400 | pesan validasi (key, title, ...) |
