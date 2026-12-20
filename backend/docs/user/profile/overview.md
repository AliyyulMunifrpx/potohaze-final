# Profil akun (`/users/me`)

Profil = **data akun si pemilik**: nama, email, password, zona waktu, foto profil. Data usaha/studio (nama bisnis, sosmed, logo, dst) adalah resource terpisah (`/business`, fitur berikutnya).

Semua endpoint: **login (cookie)**, **tanpa cek plan** (trial / expired tetap boleh mengurus akunnya).

| Method | URL                              | Fungsi                                          | Doc                                                        |
| ------ | -------------------------------- | ----------------------------------------------- | ---------------------------------------------------------- |
| GET    | `/api/users/me`                  | data akun (sudah ada, dipindah dari `/auth/me`) |                                                            |
| PATCH  | `/api/users/me`                  | ubah nama dan / atau zona waktu                 | [update-me.md](update-me.md)                               |
| PUT    | `/api/users/me/avatar`           | upload foto profil (multipart)                  | [upload-avatar.md](upload-avatar.md)                       |
| DELETE | `/api/users/me/avatar`           | hapus foto profil                               | [delete-avatar.md](delete-avatar.md)                       |
| POST   | `/api/users/me/email`            | minta ganti email (konfirmasi di 2 email)       | [change-email.md](change-email.md)                         |
| POST   | `/api/auth/confirm-email-change` | **publik**, dipanggil halaman konfirmasi        | [confirm-email-change.md](../auth/confirm-email-change.md) |
| PATCH  | `/api/users/me/password`         | ganti password (kirim password lama + baru)     | [change-password.md](change-password.md)                   |

"Lupa password" tetap di [forgot-password](../auth/forgot-password.md) / [reset-password](../auth/reset-password.md) (untuk yang lupa password lama).

## Aturan ringkas

- **Nama / zona waktu**: lewat PATCH biasa. Email dan password **tidak** bisa lewat PATCH `/me` (ditolak 400); keduanya punya endpoint sendiri.
- **Email**: perlu konfirmasi di **email lama dan email baru** (Supabase "Secure email change"). Email akun baru berganti setelah keduanya dikonfirmasi. Tidak minta password. Akun Google (saja atau gabungan) tidak boleh ganti email: EMAIL_MANAGED_BY_GOOGLE.
- **Password**: kirim password lama + baru. Akun yang hanya login lewat Google tidak punya password -> `PASSWORD_NOT_SET`. Setelah berhasil, **session lain keluar, session sekarang tetap**.
- **Foto**: diunggah lewat backend (maks 2 MB, JPEG / PNG / WebP), disimpan di bucket publik Supabase Storage.

## Field baru di `GET /api/users/me`

`avatar_url` (string | `null`) dan `timezone` (kalau belum ada). Lihat [setup](../setup/profile-setup.md).

## Setup

[profile-setup.md](../setup/profile-setup.md) (Prisma, bucket, env, pengaturan Supabase, mount route).
