# Gallery (pilih foto oleh klien)

Satu booking punya **satu gallery**: link folder Google Drive, kuota pilihan, batas waktu memilih, dan **catatan foto yang dipilih klien**. Klien membukanya lewat halaman tracking publik (`/track/[token]`), jadi link tracking booking itu harus menyala ([tracking](../tracking/overview.md)).

**Gallery gratis**: tidak butuh trial / PRO aktif. Akun expired pun boleh membuat, mengubah, mengirim, dan menghapus gallery. (Yang tetap kena plan: menyalakan link tracking-nya. Lihat catatan di bawah.)

## Pembagian tugas

| Siapa                   | Apa                                                                                                |
| ----------------------- | -------------------------------------------------------------------------------------------------- |
| Fotografer              | isi link folder Drive (harus publik), kuota, durasi, lalu "Kirim ke klien"                         |
| Backend                 | validasi link (folder publik?), hitung batas waktu, simpan pilihan klien                           |
| FE (halaman klien)      | tampilkan foto dari folder Drive publik, klien menandai foto, kirim daftar `{id, name}` ke backend |
| FE (halaman fotografer) | tampilkan pilihan klien, dan/atau susun pesan chat dari daftar nama foto                           |

Backend **tidak** membaca isi folder Drive dan tidak memverifikasi bahwa foto yang dipilih benar ada di folder. Daftar pilihan adalah data kiriman klien apa adanya (format dan panjang divalidasi, isinya tidak).

## Alur

1. Fotografer mengisi gallery: link folder Drive, kuota (opsional), durasi (hari). Server mengecek folder-nya **publik** (lihat bawah). Status **DRAFT**: klien belum melihat apa-apa.
2. **"Kirim ke klien"** (`POST /bookings/:id/gallery/send`). Folder dicek publik lagi, hitungan durasi mulai. Status **OPEN**: klien melihat link, kuota, batas waktu.
3. Klien memilih foto, FE memanggil [`PUT /public/tracking/:token/gallery/selection`](selection.md). Boleh berkali-kali; yang terakhir menggantikan yang sebelumnya.
4. Lewat batas waktu: **EXPIRED**. Link Drive hilang dari response klien, klien tidak bisa lagi mengubah pilihan. Pilihan yang sudah tersimpan tetap terlihat.
5. Klien minta tambah waktu: fotografer menaikkan `duration_days` (memperpanjang dari tanggal kirim yang sama) atau menekan "Kirim ke klien" lagi (hitung ulang dari hari ini).

## Validasi link Drive

- Harus link **folder** `drive.google.com` (`/drive/folders/<id>`, `/drive/u/0/folders/<id>`, `/folderview?id=`, `/open?id=`). Link file, Google Docs, atau domain lain ditolak `400` (pesan validasi).
- Folder harus **"Anyone with the link" (Siapa saja yang memiliki link) minimal Viewer**. Server memintanya ke Drive API tanpa login, jadi hanya lolos kalau memang publik.
- Pengecekan dilakukan saat **simpan** (hanya kalau link/folder-nya berubah) dan saat **kirim ke klien** (karena pengaturan berbagi bisa diubah setelah disimpan).
- Setup server (API key): [drive-api-setup.md](../setup/drive-api-setup.md).
- Keterbatasan: folder lama (sebelum 2021) yang butuh _resource key_ bisa dianggap tidak publik. Minta fotografer membuat ulang link berbagi (Share -> Anyone with the link -> Copy link).

## Aturan

- **Status nggak disimpan**, dihitung dari `opens_at` dan `select_until`:
  - `opens_at` kosong -> `DRAFT`
  - sekarang <= `select_until` -> `OPEN`
  - sekarang > `select_until` -> `EXPIRED`
- **Batas waktu = akhir hari (23:59:59) zona waktu akun fotografer**, pada tanggal _hari kirim + durasi_. Contoh: dikirim 1 Des jam 10.00 WIB, durasi 7 hari -> sampai 8 Des 23:59:59 WIB.
- **Kuota ditegakkan saat klien menyimpan pilihan**: lebih dari kuota ditolak `SELECTION_OVER_QUOTA`. `quota: null` = tidak dibatasi (maks 500 foto per simpan).
- Durasi 1-365 hari (bawaan 7). Kuota 1-100.000.
- Mengganti ke **folder Drive lain** mengosongkan pilihan klien yang lama (id file dari folder lama sudah tidak berlaku). Mengubah kuota / durasi tidak menghapus pilihan.
- Mengubah gallery sebelum dikirim tidak memulai hitungan waktu. Mengubah `duration_days` setelah dikirim menghitung ulang `select_until` dari `opens_at`.
- Booking `CANCELLED`: gallery nggak ditampilkan ke klien, "Kirim ke klien" ditolak (`BOOKING_CANCELLED`), klien tidak bisa menyimpan pilihan.
- Menghapus booking ikut menghapus gallery-nya.

## Endpoint

| Method | URL                                             | Auth      | Doc                                                                                    |
| ------ | ----------------------------------------------- | --------- | -------------------------------------------------------------------------------------- |
| GET    | `/api/bookings/:id/gallery`                     | cookie    | [get-gallery.md](get-gallery.md)                                                       |
| PUT    | `/api/bookings/:id/gallery`                     | cookie    | [save-gallery.md](save-gallery.md)                                                     |
| POST   | `/api/bookings/:id/gallery/send`                | cookie    | [send-gallery.md](send-gallery.md)                                                     |
| DELETE | `/api/bookings/:id/gallery`                     | cookie    | [delete-gallery.md](delete-gallery.md)                                                 |
| PUT    | `/api/public/tracking/:token/gallery/selection` | tidak ada | [selection.md](selection.md)                                                           |
| GET    | `/api/public/tracking/:token`                   | tidak ada | [get-public-tracking.md](../tracking/public/get-public-tracking.md) (bagian `gallery`) |

## Objek gallery (sisi fotografer)

```json
{
  "id": "uuid",
  "drive_url": "https://drive.google.com/drive/folders/1AbC...",
  "drive_folder_id": "1AbC...",
  "quota": 30,
  "duration_days": 7,
  "status": "OPEN",
  "opens_at": "2026-12-01T03:00:00.000Z",
  "select_until": "2026-12-08T16:59:59.999Z",
  "selection": {
    "count": 2,
    "updated_at": "2026-12-02T08:15:00.000Z",
    "items": [
      { "id": "1XyZ...", "name": "IMG_0012.jpg" },
      { "id": "1QrS...", "name": "IMG_0034.jpg" }
    ]
  }
}
```

- `opens_at` dan `select_until` bernilai `null` selama `DRAFT`. Semua waktu UTC; tampilkan dengan zona waktu akun.
- `selection` bernilai `null` kalau klien belum pernah menyimpan pilihan. `selection.items: []` berarti klien pernah menyimpan lalu mengosongkan.

## Error code

| Status | Code                    | Arti                                                                               |
| ------ | ----------------------- | ---------------------------------------------------------------------------------- |
| 404    | `BOOKING_NOT_FOUND`     | booking tidak ada / bukan milik user                                               |
| 404    | `GALLERY_NOT_FOUND`     | booking itu belum punya gallery (send / delete)                                    |
| 409    | `BOOKING_CANCELLED`     | "Kirim ke klien" untuk booking yang dibatalkan                                     |
| 400    | pesan validasi          | `drive_url` bukan link folder Drive, kuota / durasi di luar batas, field asing     |
| 400    | `DRIVE_LINK_NOT_PUBLIC` | folder tidak publik ("Anyone with the link" belum diaktifkan) atau tidak ditemukan |
| 400    | `DRIVE_LINK_NOT_FOLDER` | link menunjuk ke file, bukan folder                                                |
| 400    | `DRIVE_LINK_INVALID`    | (send) gallery lama berisi link non-Drive; simpan ulang dengan link folder         |
| 502    | `DRIVE_CHECK_FAILED`    | Drive API gagal / timeout / kuota API habis. Bukan salah user, coba lagi           |
| 500    | `DRIVE_API_KEY_MISSING` | server belum diberi `GOOGLE_DRIVE_API_KEY`                                         |

## Catatan

- Menyalakan link tracking (`PUT /bookings/:id/tracking`) masih dibatasi plan aktif seperti sebelumnya. Kalau gallery mau benar-benar gratis dari ujung ke ujung, aturan itu juga perlu dilonggarkan (belum diubah di paket ini).
- Halaman klien tetap dibatasi `PUBLIC_TRACKING_REQUIRES_ACTIVE_PLAN` (config tracking) kalau flag itu menyala.

## Setup

1. Terapkan [`prisma/gallery-update.prisma`](../../prisma/gallery-update.prisma) (3 kolom baru di `bookingGallery`), lalu `npx prisma migrate dev --name gallery_selection`. Kolom lama tidak dihapus.
2. Isi env `GOOGLE_DRIVE_API_KEY` ([drive-api-setup.md](../setup/drive-api-setup.md)).
3. Mount router gallery **sebelum** `/bookings` dan **tanpa** plan guard (snippet di pesan pengiriman).
