# POST /api/admin/help/assets

**Auth**: cookie, role `SUPER_ADMIN`.

Unggah gambar ke perpustakaan gambar bantuan (mis. tangkapan layar). Dipakai blok [`image`](../block-format.md).

## Body

`multipart/form-data`:

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `name` | string | ya | label untuk admin, 1–100 (mis. "Tombol tambah booking") |
| `file` | file | ya | PNG / WebP / JPEG, maks **3 MB**. Tipe ditentukan dari **isi** file, bukan nama / header. SVG ditolak. Di server: dikecilkan ke dalam 1600 × 1600 px (tanpa crop / perbesar), diubah ke **WebP** kualitas tinggi, metadata dibuang |

Bucket: `HELP_BUCKET` (default `help-assets`, harus **public**).

## Response 201

```json
{ "data": { "id": "uuid", "name": "Tombol tambah booking", "url": "https://<proyek>.supabase.co/storage/v1/object/public/help-assets/assets/<uuid>.webp", "mime": "image/webp", "size": 48213, "used_by": 0, "created_at": "..." } }
```

`id` yang dipakai di `blocks[].asset`.

## Error

| Status | Code |
|---|---|
| 400 | pesan validasi (`name`) |
| 400 | `HELP_ASSET_FILE_REQUIRED` |
| 400 | `HELP_ASSET_INVALID_TYPE` (`details: { allowed }`) |
| 413 | `HELP_ASSET_TOO_LARGE` (`details: { max_bytes }`) |
| 502 | `STORAGE_ERROR` |
