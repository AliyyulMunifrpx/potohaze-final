# Register

`POST /api/auth/register`

Auth: tidak perlu

Bikin akun baru dan kirim email verifikasi. Role selalu `USER`. **Belum ada session**, user harus verifikasi email dulu lalu login.

## Request

Body (JSON):

| Field           | Tipe   | Wajib | Aturan                                 |
| --------------- | ------ | ----- | -------------------------------------- |
| `name`          | string | ya    | max 100 karakter                       |
| `email`         | string | ya    | format email, otomatis lowercase       |
| `password`      | string | ya    | min 8, max 72 karakter                 |
| `business_name` | string | tidak | max 100 karakter, boleh kosong/null    |
| `captcha_token` | string | ya    | token dari widget Cloudflare Turnstile |

```json
{
  "name": "Budi Santoso",
  "email": "budi@example.com",
  "password": "rahasia123",
  "business_name": "Budi Photography",
  "captcha_token": "0.AbCd..."
}
```

## Response sukses

`201 Created`

```json
{
  "data": {
    "email": "budi@example.com",
    "message": "Registrasi berhasil, cek email untuk verifikasi"
  }
}
```

## Error

| Status | Pesan                   | Kapan                                                              |
| ------ | ----------------------- | ------------------------------------------------------------------ |
| 400    | pesan Joi               | Validasi gagal (email salah format, password < 8, dll)             |
| 409    | `Email sudah terdaftar` | Email sudah dipakai akun terverifikasi                             |
| 400    | `CAPTCHA_REQUIRED`      | `captcha_token` nggak dikirim                                      |
| 400    | `CAPTCHA_FAILED`        | Token salah / kadaluarsa / sudah dipakai                           |
| 503    | `CAPTCHA_UNAVAILABLE`   | Cloudflare nggak terjangkau, suruh coba lagi                       |
| 400    | pesan dari Supabase     | Error lain dari Supabase (mis. password ditolak, rate limit email) |
| 409    | EMAIL_USES_GOOGLE       | Email itu akun yang hanya login Google.                            |

## Catatan frontend

- Setelah sukses, tampilkan halaman "Cek email kamu" + tombol kirim ulang ([resend-verification](resend-verification.md)).
- Daftar ulang dengan email yang **belum** diverifikasi nggak error, Supabase cuma kirim ulang email verifikasi.
- Link di email mengarah ke `EMAIL_REDIRECT_URL` (halaman frontend).
