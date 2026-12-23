# POST /api/admin/collage-assets

**Auth**: cookie, role `SUPER_ADMIN`.

Unggah gambar dekorasi (daun, pita, bingkai, dll) ke perpustakaan gambar kolase. Gambar lalu dipakai template sebagai elemen [`image`](../template-format.md#image-gambar-dekorasi) (dekorasi) atau sebagai [foto contoh slot](../template-format.md#photo) (`photo.sample`). Batas 2 MB sama untuk keduanya.

## Body

`multipart/form-data`:

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `name` | string | ya | label untuk admin, 1–100 karakter (mis. "Daun pojok kiri") |
| `file` | file | ya | PNG / WebP / JPEG, maks **2 MB**. Tipe ditentukan dari **isi** file, bukan nama / header. SVG ditolak. Pakai PNG / WebP untuk latar transparan (transparansi dipertahankan). Di server: dikecilkan ke dalam 2000 × 2000 px (tanpa crop / perbesar), diubah ke **WebP**, metadata dibuang |

Isi bucket: `COLLAGE_BUCKET` (default `collage-assets`, harus **public**).

## Response 201

```json
{ "data": { "id": "uuid", "name": "Daun pojok kiri", "url": "https://<proyek>.supabase.co/storage/v1/object/public/collage-assets/assets/<uuid>.webp", "mime": "image/webp", "size": 48213, "used_by": 0, "created_at": "..." } }
```

`id` yang dipakai di `layout.elements[].asset`.

## Error

| Status | Code |
|---|---|
| 400 | pesan validasi (`name`) |
| 400 | `COLLAGE_ASSET_FILE_REQUIRED` |
| 400 | `COLLAGE_ASSET_INVALID_TYPE` (`details: { allowed }`) |
| 413 | `COLLAGE_ASSET_TOO_LARGE` (`details: { max_bytes }`) |
| 502 | `STORAGE_ERROR` |
