# POST /api/auth/reset-password

Ganti password memakai `token_hash` dari link email. **Auth**: tidak ada (token_hash adalah buktinya).

## Body

| Field        | Tipe   | Wajib | Keterangan                                  |
| ------------ | ------ | ----- | ------------------------------------------- |
| `token_hash` | string | ya    | dari query `?token_hash=` di link email     |
| `password`   | string | ya    | 8-72 karakter (aturan sama dengan register) |

Field lain (mis. `email`, `user_id`) diabaikan: akun yang diganti passwordnya ditentukan token, bukan input.

## Response 200

```json
{
  "data": {
    "message": "Password berhasil diubah, silakan masuk dengan password baru"
  }
}
```

- **Tidak ada auto-login**: tidak ada cookie baru. FE arahkan ke halaman login dengan notifikasi sukses.
- **Semua session akun itu dicabut** (perangkat lain, termasuk penyerang yang sempat masuk). Cookie login lama di browser ini ikut dihapus.
- Token sekali pakai. Link yang sama dipakai dua kali: yang kedua `RESET_LINK_INVALID`.

## Error

| Status | Code                  | Arti                                             | Aksi FE                                                                  |
| ------ | --------------------- | ------------------------------------------------ | ------------------------------------------------------------------------ |
| 400    | `RESET_LINK_INVALID`  | link kedaluwarsa / sudah dipakai / salah         | tawarkan "Minta link baru" (ke forgot-password)                          |
| 400    | `WEAK_PASSWORD`       | ditolak aturan password Supabase                 | minta password lain; **link sudah terpakai**, user perlu minta link baru |
| 400    | pesan validasi        | password < 8 / > 72, token kosong / format salah | tampilkan di form                                                        |
| 403    | `ORIGIN_NOT_ALLOWED`  | origin bukan frontend                            | cek konfigurasi                                                          |
| 502    | `AUTH_PROVIDER_ERROR` | Supabase bermasalah                              | coba lagi                                                                |

## Catatan

- Token dipakai saat tombol "Simpan" ditekan, bukan saat halaman dibuka, jadi pemindai link di aplikasi email (yang membuka link otomatis) tidak menghabiskan tokennya.
- Supaya `WEAK_PASSWORD` nggak menghabiskan link: aturan password di Supabase (Authentication → Policies) jangan lebih ketat dari aturan 8 karakter di FE/Joi, atau samakan aturannya di FE.
- Gagal mencabut session lama (jarang) hanya dicatat di log; password tetap berhasil diganti dan responsnya 200.

## Alur FE

1. `/auth/forgot-password`: input email + Turnstile → `POST /auth/forgot-password` → "Cek email kamu" + cooldown.
2. `/auth/reset-password?token_hash=...`: input password baru + konfirmasi (cek sama di FE) → `POST /auth/reset-password { token_hash, password }`.
3. Sukses → `router.replace("/auth/login")` + notifikasi. `RESET_LINK_INVALID` → tombol ke halaman forgot-password.
