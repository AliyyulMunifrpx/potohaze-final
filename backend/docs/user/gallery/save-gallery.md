# PUT /api/bookings/:id/gallery

**Auth**: cookie. **Plan**: tidak diperlukan (gallery gratis).

Buat atau ubah gallery booking ini (satu per booking). Gallery baru berstatus `DRAFT` sampai [dikirim ke klien](send-gallery.md).

| Field           | Tipe              | Wajib | Keterangan                                                                                                        |
| --------------- | ----------------- | ----- | ----------------------------------------------------------------------------------------------------------------- |
| `drive_url`     | string            | ya    | Link **folder** Google Drive (`https://drive.google.com/drive/folders/<id>`), folder harus "Anyone with the link" |
| `quota`         | integer \| `null` | tidak | 1-100.000. `null` = tidak dibatasi. Tidak dikirim = nilai lama (kosong untuk gallery baru)                        |
| `duration_days` | integer           | tidak | 1-365. Tidak dikirim = nilai lama (bawaan 7 untuk gallery baru)                                                   |

```json
{
  "drive_url": "https://drive.google.com/drive/folders/1AbC...?usp=sharing",
  "quota": 30,
  "duration_days": 7
}
```

Response 200: objek gallery ([overview](overview.md#objek-gallery-sisi-fotografer)).

## Pengecekan folder

Server memeriksa ke Drive bahwa folder itu ada dan bisa dilihat siapa saja yang punya link. Pengecekan hanya dilakukan kalau gallery baru atau **link/folder berubah**; mengubah kuota atau durasi saja tidak memanggil Drive.

Ganti ke folder lain -> pilihan klien yang lama dikosongkan (`selection: null`).

## Memperpanjang waktu

Kalau gallery **sudah dikirim**, mengubah `duration_days` menghitung ulang `select_until` dari tanggal kirim (`opens_at`) yang sama. Menaikkan durasi memperpanjang, dan membuka lagi gallery yang sudah `EXPIRED`. Menurunkan durasi bisa langsung menutupnya. Mau menghitung dari hari ini: pakai [send](send-gallery.md) lagi.

`opens_at` / `select_until` / `status` / `selection` tidak bisa dikirim client (ditolak 400).

## Error

| Status | Code                    | Keterangan                                                                                                               |
| ------ | ----------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| 404    | `BOOKING_NOT_FOUND`     |                                                                                                                          |
| 400    | pesan validasi          | `drive_url` kosong / bukan link folder Drive, kuota atau durasi di luar batas, field asing                               |
| 400    | `DRIVE_LINK_NOT_PUBLIC` | folder tidak publik / tidak ditemukan. Tampilkan petunjuk: Share -> General access -> **Anyone with the link** -> Viewer |
| 400    | `DRIVE_LINK_NOT_FOLDER` | link menunjuk ke file                                                                                                    |
| 502    | `DRIVE_CHECK_FAILED`    | Drive API bermasalah, coba lagi                                                                                          |
| 500    | `DRIVE_API_KEY_MISSING` | env server belum diisi                                                                                                   |
