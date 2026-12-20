# Aturan akun: Google vs email + password

Satu email bisa punya cara login Google, email + password, atau keduanya. Jenis akun dibaca dari **daftar identitas login di Supabase** (`app_metadata.providers`), bukan dari kolom di database kita.

## Tabel aturan

| Jenis akun                | Login password | Login Google | Ganti password             | Ganti email                           |
| ------------------------- | -------------- | ------------ | -------------------------- | ------------------------------------- |
| Email saja                | ya             | tidak        | ya                         | ya                                    |
| Google saja               | tidak          | ya           | tidak (`PASSWORD_NOT_SET`) | tidak (`EMAIL_MANAGED_BY_GOOGLE`)     |
| Gabungan (Google + email) | ya             | ya           | ya                         | **tidak** (`EMAIL_MANAGED_BY_GOOGLE`) |

**Akun gabungan terjadi** kalau (a) orang yang sudah punya akun email/password login dengan Google memakai email yang sama (Supabase menggabungkan otomatis dan ini tidak bisa dimatikan), atau (b) user Google-only membuat password lewat "Lupa password". Data, plan, dan booking tetap satu.

"Lupa password" **tetap boleh** untuk akun Google-only: itulah cara user Google menambah password (akunnya lalu jadi gabungan).

## Kode error baru

| Endpoint                       | Status | Code                      | Kapan                                                                                                                                                                                                |
| ------------------------------ | ------ | ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /api/auth/register`      | 409    | `EMAIL_USES_GOOGLE`       | email itu sudah dipakai akun yang **hanya** Google. FE: "Email ini terdaftar lewat Google, silakan masuk dengan Google". Email/password atau gabungan tetap `409 Email sudah terdaftar` seperti dulu |
| `POST /api/auth/login`         | 400    | `EMAIL_USES_GOOGLE`       | login password gagal dan email itu akun Google-only. FE: tampilkan tombol "Lanjutkan dengan Google". Password salah di akun lain tetap `401 Email atau password salah`                               |
| `POST /api/users/me/email`     | 400    | `EMAIL_MANAGED_BY_GOOGLE` | akun Google-only atau gabungan                                                                                                                                                                       |
| `PATCH /api/users/me/password` | 400    | `PASSWORD_NOT_SET`        | akun Google-only (sudah ada sebelumnya)                                                                                                                                                              |

Login memakai **400** (bukan 401) khusus untuk `EMAIL_USES_GOOGLE` supaya interceptor FE tidak mengira session habis; 401 tetap untuk email/password salah.

## `GET /api/auth/me`: field baru `auth`

```json
{
  "data": {
    "id": "...",
    "name": "...",
    "email": "...",
    "role": "USER",
    "auth": {
      "has_password": true,
      "has_google": true,
      "can_change_password": true,
      "can_change_email": false
    }
  }
}
```

| Field                 | Arti                             |
| --------------------- | -------------------------------- |
| `has_password`        | punya identitas email + password |
| `has_google`          | punya identitas Google           |
| `can_change_password` | = `has_password`                 |
| `can_change_email`    | = `!has_google`                  |

FE di halaman profil: `can_change_email === false` -> sembunyikan / disable form ganti email dan beri info "Email akun ini terhubung dengan Google". `can_change_password === false` -> disable form dan tampilkan "Akun ini masuk lewat Google. Mau membuat password? Gunakan Lupa password". Nilainya ikut berubah di `/me` berikutnya (mis. setelah user membuat password).

## Catatan

- `EMAIL_USES_GOOGLE` memberi tahu bahwa email itu terdaftar dan memakai Google (celah enumerasi email yang sengaja diterima: tanpa ini user Google-only hanya melihat "email sudah terdaftar" / "password salah" dan bingung). Register dan login sudah punya captcha / rate limit; tambahkan rate limit di `/api/auth/login` kalau belum.
- Super admin tidak bisa login Google, jadi tidak terdampak.
- Jenis akun dicek ke Supabase (`auth.admin.getUserById`) di register (hanya kalau email sudah ada di database kita) dan di login (hanya kalau Supabase membalas kegagalan kredensial 400). Kalau pengecekan itu sendiri gagal: register ikut gagal (tidak lanjut `signUp`), login jatuh ke `401 Email atau password salah`.
