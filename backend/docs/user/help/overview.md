# Bantuan halaman (tombol "?")

Di tiap halaman aplikasi user ada tombol "?" yang membuka penjelasan halaman itu. **Isinya ditulis super admin** dan disimpan di backend, jadi menambah fitur / halaman baru cukup menambah halaman bantuan lewat API admin, tanpa mengubah kode backend.

## Ide utama

- Satu halaman bantuan = satu **`key`** (pengenal tetap, mis. `dashboard`, `booking-detail`, `laporan`) + `title` + **`blocks`** (isi).
- **FE memetakan halaman -> key** (satu konstanta per halaman, bukan path URL, supaya halaman dinamis seperti `/bookings/[id]` tetap satu key `booking-detail`). Admin harus membuat halaman bantuan dengan key yang sama persis. `key` tidak bisa diubah setelah dibuat.
- Isi = **blok terstruktur**, bukan HTML / markdown: `heading`, `paragraph`, `list` (poin / langkah bernomor), `callout` (catatan), `image`. FE merender per tipe blok, jadi tidak ada risiko script dan tampilannya konsisten. Format: [block-format.md](block-format.md).
- **Gambar** diunggah ke perpustakaan gambar bantuan (Supabase Storage, bucket publik), lalu dipakai blok `image` lewat id. Gambar yang masih dipakai halaman tidak bisa dihapus.
- Bantuan **tidak dibatasi plan**: semua user yang login (free, trial, PRO, expired) bisa membukanya.

## Alur frontend

1. Sekali setelah login (atau saat membuka aplikasi): `GET /api/help` -> daftar `{ key, title }` halaman yang punya bantuan. Simpan di cache / state global.
2. Di tiap halaman: tampilkan tombol "?" **hanya kalau key halaman itu ada di daftar**. Halaman tanpa bantuan tidak punya tombol.
3. Saat tombol diklik: `GET /api/help/:key` -> `{ key, title, blocks, updated_at }`. Render `blocks` dalam modal / drawer.
4. `404 HELP_PAGE_NOT_FOUND` (mis. admin baru menonaktifkannya): tutup tombol / tampilkan "Bantuan belum tersedia".

Gambar: muat dengan `<img src={block.url} alt={block.alt ?? block.caption ?? ""} loading="lazy">` dan tampilkan `caption` di bawahnya kalau ada. Tidak perlu `crossOrigin` karena ini bukan canvas. `url` bisa `null` kalau gambarnya hilang: lewati blok itu.

## Alur admin

1. (Opsional) unggah gambar: `POST /api/admin/help/assets` -> `id`.
2. `POST /api/admin/help/pages` dengan `key`, `title`, `blocks`.
3. Mengubah isi: `PATCH /api/admin/help/pages/:id` dengan `blocks` baru (menggantikan seluruh isi). `is_active: false` menyembunyikan tombol "?" tanpa menghapus isi.

Editor admin di FE: daftar blok yang bisa ditambah / digeser / dihapus, satu form kecil per tipe blok. Respons `GET` bisa dikirim balik lewat `PATCH` apa adanya (`url` di blok `image` diabaikan).

## Endpoint

| Method | URL | Auth | Doc |
|---|---|---|---|
| GET | `/api/help` | user | [user/list-pages.md](user/list-pages.md) |
| GET | `/api/help/:key` | user | [user/get-page.md](user/get-page.md) |
| GET | `/api/admin/help/pages` | super admin | [admin/list-pages.md](admin/list-pages.md) |
| POST | `/api/admin/help/pages` | super admin | [admin/create-page.md](admin/create-page.md) |
| GET | `/api/admin/help/pages/:id` | super admin | [admin/get-page.md](admin/get-page.md) |
| PATCH | `/api/admin/help/pages/:id` | super admin | [admin/update-page.md](admin/update-page.md) |
| DELETE | `/api/admin/help/pages/:id` | super admin | [admin/delete-page.md](admin/delete-page.md) |
| GET | `/api/admin/help/assets` | super admin | [admin/list-assets.md](admin/list-assets.md) |
| POST | `/api/admin/help/assets` | super admin | [admin/upload-asset.md](admin/upload-asset.md) |
| DELETE | `/api/admin/help/assets/:id` | super admin | [admin/delete-asset.md](admin/delete-asset.md) |
