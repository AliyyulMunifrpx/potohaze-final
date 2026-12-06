# Business / studio

Data usaha fotografer, **terpisah dari profil akun** ([profil](../user/overview.md)): nama usaha, sosmed, kontak, alamat, link Google, logo.

Semua endpoint: auth cookie, **tanpa cek plan** (akun trial / expired tetap boleh mengisi data usahanya).

| Method | URL                  | Doc                                      |
| ------ | -------------------- | ---------------------------------------- |
| GET    | `/api/business`      | [get-business.md](get-business.md)       |
| PATCH  | `/api/business`      | [update-business.md](update-business.md) |
| PUT    | `/api/business/logo` | [upload-logo.md](upload-logo.md)         |
| DELETE | `/api/business/logo` | [delete-logo.md](delete-logo.md)         |

## Objek business

```json
{
  "business_name": "Hann Photo",
  "instagram": "hann.photo",
  "facebook": "https://facebook.com/hannphoto",
  "tiktok": "hann.photo",
  "whatsapp": "081234567890",
  "address": "Jl. Mawar 1\nSemarang",
  "google_link": "https://maps.app.goo.gl/abc",
  "logo_url": "https://xxxx.supabase.co/storage/v1/object/public/profile-images/logos/<user>/<uuid>.png"
}
```

Belum pernah diisi: semua field `null` (bentuk objek selalu sama).

## Aturan isian (PATCH)

Nilai yang diketik dirapikan server, jadi yang tersimpan (dan dikembalikan) sudah bentuk baku:

| Field           | Diterima                                                                          | Disimpan                                                                                             |
| --------------- | --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `business_name` | teks, maks 100, tanpa karakter kontrol                                            | di-trim                                                                                              |
| `instagram`     | `@Hann.Photo`, `hann.photo`, `https://instagram.com/hann.photo/`                  | handle huruf kecil tanpa `@` (maks 30 karakter, huruf/angka/`.`/`_`)                                 |
| `tiktok`        | `@hann_photo`, `https://www.tiktok.com/@hann_photo?lang=id`                       | handle huruf kecil tanpa `@` (2-24 karakter). Link pendek `vm.tiktok.com/...` ditolak (bukan handle) |
| `facebook`      | `facebook.com/hannphoto`, `https://m.facebook.com/...`, `fb.com/...`, `fb.me/...` | URL `https://...`. Host harus Facebook asli (`facebook.com.evil.com` ditolak), wajib ada path        |
| `whatsapp`      | `0812-3456-7890`, `+62 812 3456 7890`, `+14155550123`                             | `+62`/`62` jadi `08...`; nomor luar negeri dibersihkan spasi dan `-`. 8-20 digit, boleh diawali `+`  |
| `address`       | teks maks 500, boleh baris baru                                                   | di-trim                                                                                              |
| `google_link`   | URL `http(s)` apa saja (Google Maps, Google Business, dst)                        | disimpan seperti diketik (di-trim)                                                                   |

- Kirim `""` atau `null` untuk **mengosongkan** field. Field yang tidak dikirim tidak berubah.
- `business_name` disimpan di akun (dipakai register, admin, dan tracking), sisanya di tabel `business`. Keduanya diubah dalam satu transaksi: kalau satu gagal, tidak ada yang berubah.

## Yang tampil ke klien

Halaman tracking publik (`/track/[token]`) memakai `business_name` (sebagai `business.name`), `logo_url`, dan `whatsapp` (supaya klien bisa menghubungi studio). Instagram, Facebook, TikTok, alamat, dan link Google **tidak** ikut. Lihat [get-public-tracking.md](../tracking/public/get-public-tracking.md).

## Setup

Logo memakai bucket Supabase Storage yang sama dengan foto profil (`PROFILE_BUCKET`, default `profile-images`, harus **public**). Lihat [profile-setup.md](../setup/profile-setup.md) (dari paket profil). Migrasi: `npx prisma migrate dev --name business`.
