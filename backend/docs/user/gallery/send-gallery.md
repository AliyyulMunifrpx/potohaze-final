# POST /api/bookings/:id/gallery/send

**Auth**: cookie. **Plan**: tidak diperlukan (gallery gratis).

Tombol **"Kirim ke klien"**: membuka gallery untuk klien dan memulai hitungan durasi dari sekarang. Body kosong.

- Folder Drive dicek **publik lagi** sebelum dikirim (pengaturan berbagi bisa berubah sejak disimpan).
- `opens_at` = sekarang.
- `select_until` = akhir hari (23:59:59, zona waktu akun fotografer) pada tanggal *hari ini + `duration_days`*.
- Dipanggil lagi = hitung ulang dari sekarang (cara membuka gallery yang sudah `EXPIRED`, atau mengulang hitungan). Pilihan klien yang sudah tersimpan tidak dihapus.

Response 200: objek gallery ([overview](overview.md#objek-gallery-sisi-fotografer)), `status: "OPEN"`.

Klien melihat gallery di halaman tracking (`/track/[token]`), jadi link tracking booking ini harus menyala. FE sebaiknya menawarkan menyalakannya (lihat [set-tracking.md](../tracking/user/set-tracking.md)) dan menampilkan link untuk disalin.

## Error

| Status | Code | Keterangan |
|---|---|---|
| 404 | `BOOKING_NOT_FOUND` | |
| 404 | `GALLERY_NOT_FOUND` | isi gallery dulu lewat [PUT](save-gallery.md) |
| 409 | `BOOKING_CANCELLED` | booking dibatalkan |
| 400 | `DRIVE_LINK_NOT_PUBLIC` / `DRIVE_LINK_NOT_FOLDER` | folder sudah tidak publik / bukan folder |
| 400 | `DRIVE_LINK_INVALID` | gallery lama berisi link non-Drive; simpan ulang dengan link folder |
| 502 | `DRIVE_CHECK_FAILED` | Drive API bermasalah, coba lagi |
| 500 | `DRIVE_API_KEY_MISSING` | env server belum diisi |
