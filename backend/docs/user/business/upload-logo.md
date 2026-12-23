# PUT /api/business/logo

Upload / ganti logo usaha. Dikirim lewat backend (`multipart/form-data`), bukan langsung ke storage.

**Auth**: cookie. **Plan**: tidak dicek.

## Request

`Content-Type: multipart/form-data`, satu file di field **`file`**.

- Tipe: JPG, PNG, atau WebP. Tipe ditentukan dari **isi file**, bukan dari nama / header, jadi file yang cuma diganti ekstensinya ditolak. GIF dan SVG ditolak.
- Ukuran maks **2 MB** (file yang dikirim).
- Gambar diproses di server: dikecilkan ke dalam kotak 1000 × 1000 px (tanpa crop, tidak pernah diperbesar), diubah ke **WebP**, dan metadata (EXIF, termasuk lokasi GPS) dibuang. Logo transparan tetap transparan. Tidak di-crop, jadi logo panjang tetap utuh.

```js
const fd = new FormData();
fd.append("file", fileInput.files[0]);
await fetch("/api/business/logo", { method: "PUT", body: fd, credentials: "include" });
// jangan set Content-Type manual; browser mengisi boundary-nya
```

## Response 200

```json
{ "data": { "logo_url": "https://xxxx.supabase.co/storage/v1/object/public/profile-images/logos/<user>/<uuid>.webp" } }
```

Nama file selalu baru (uuid), jadi URL berubah setiap ganti logo. Pakai nilai terbaru dari response, jangan di-cache di FE.

## Error

| Status | Kode | Arti |
|---|---|---|
| 400 | `LOGO_FILE_REQUIRED` | tidak ada file (atau bukan multipart) |
| 400 | `UPLOAD_FAILED` | field bukan `file`, lebih dari satu file, atau multipart rusak |
| 400 | `LOGO_INVALID_TYPE` | bukan JPG / PNG / WebP (`details.allowed` berisi daftar) |
| 413 | `LOGO_TOO_LARGE` | lebih dari 2 MB (`details.max_bytes`) |
| 401 | | belum login |
| 502 | `STORAGE_ERROR` | Supabase Storage gagal; tidak ada yang berubah |

## Catatan

- Urutan di server: upload file baru, simpan di DB, baru hapus file lama. Kalau DB gagal, file baru dihapus lagi dan logo lama tetap ada. Kalau hanya penghapusan file lama yang gagal, request tetap `200`.
- Logo ikut tampil di halaman tracking publik klien (`business.logo_url`).
