# PUT /api/users/me/avatar

Unggah foto profil (mengganti yang lama). **Auth**: cookie. **Plan**: tidak dicek.

`Content-Type: multipart/form-data`, **satu file di field `file`**.

| Aturan | Nilai |
|---|---|
| Tipe | JPEG, PNG, WebP. Ditentukan dari **isi file**, bukan nama / header (SVG, GIF, PDF ditolak) |
| Ukuran | maks **2 MB** (file yang dikirim) |
| Hasil | dikecilkan ke dalam 512 × 512 px (tanpa crop, tidak diperbesar), diubah ke **WebP**, metadata (EXIF / lokasi GPS) dibuang |

```js
const fd = new FormData();
fd.append("file", file); // nama field harus "file"
await api.put("/users/me/avatar", fd); // jangan set Content-Type manual, biarkan browser mengisi boundary
```

## Response 200

```json
{ "data": { "avatar_url": "https://<project>.supabase.co/storage/v1/object/public/profile-images/avatars/<user-id>/<uuid>.webp" } }
```

- URL **berubah setiap upload** (nama file unik), jadi cache browser / CDN tidak menampilkan foto lama.
- File lama dihapus otomatis setelah yang baru tersimpan.
- `avatar_url` juga muncul di `GET /api/users/me`.

## Error

| Status | Code | Arti |
|---|---|---|
| 400 | `AVATAR_FILE_REQUIRED` | tidak ada file |
| 400 | `UPLOAD_FAILED` | multipart rusak / nama field bukan `file` / lebih dari satu file |
| 400 | `AVATAR_INVALID_TYPE` | bukan JPEG / PNG / WebP (`details.allowed`) |
| 413 | `AVATAR_TOO_LARGE` | lebih dari 2 MB (`details.max_bytes`) |
| 502 | `STORAGE_ERROR` | Supabase Storage bermasalah, coba lagi |
| 401 | | belum login |

## Catatan FE

- Cek ukuran (2 MB) dan tipe di sisi client sebelum mengirim supaya errornya cepat; server tetap memeriksa ulang.
- Server mengecilkan ke 512 px sisi terpanjang tanpa crop. Kalau mau avatar persegi, crop di FE sebelum kirim (tampilkan dengan `object-fit: cover`).
