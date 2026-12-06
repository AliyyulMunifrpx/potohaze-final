# POST /api/auth/forgot-password

Kirim link reset password ke email. **Auth**: tidak ada. **Captcha**: wajib (Turnstile, sama seperti `resend-verification`).

## Body

| Field           | Tipe   | Wajib | Keterangan                                                 |
| --------------- | ------ | ----- | ---------------------------------------------------------- |
| `email`         | string | ya    | alamat email akun                                          |
| `captcha_token` | string | ya    | token Turnstile (sekali pakai; reset widget setelah error) |

## Response 200

```json
{
  "data": {
    "message": "Jika email terdaftar, link reset password sudah dikirim"
  }
}
```

Jawaban **selalu sama**: email terdaftar atau tidak, kena rate limit Supabase atau tidak. Jadi endpoint ini tidak bisa dipakai untuk mengecek email mana yang punya akun. FE tampilkan "Cek email kamu" dan pasang cooldown ~60 detik sebelum boleh kirim ulang (Supabase membatasi pengiriman email per alamat).

## Error

| Status | Code                                  | Arti                                   |
| ------ | ------------------------------------- | -------------------------------------- |
| 400    | `CAPTCHA_REQUIRED` / `CAPTCHA_FAILED` | captcha kosong / ditolak               |
| 400    | pesan validasi                        | email kosong / format salah            |
| 403    | `ORIGIN_NOT_ALLOWED`                  | origin bukan frontend (`FRONTEND_URL`) |
| 502    | `AUTH_PROVIDER_ERROR`                 | Supabase bermasalah                    |
| 503    | `CAPTCHA_UNAVAILABLE`                 | Cloudflare tidak terjangkau            |

## Setup (sekali)

1. **Supabase → Authentication → Email Templates → Reset Password**, ubah link jadi:
   ```html
   <a
     href="{{ .SiteURL }}/auth/reset-password?token_hash={{ .TokenHash }}&type=recovery"
     >Reset password</a
   >
   ```
   (`{{ .SiteURL }}` = URL frontend; sesuaikan path dengan halaman reset di FE kamu.)
2. **Supabase → Authentication → URL Configuration**: Site URL = domain frontend.
3. Opsional: `PASSWORD_RESET_REDIRECT_URL` di env backend. Tidak dipakai kalau template memakai `TokenHash`, aman dikosongkan.
4. Mount: `authRouter.use(passwordResetRouter)`.

Akun yang daftar lewat Google (tanpa password) juga bisa memakai alur ini; hasilnya mereka jadi punya password dan bisa login dengan email + password juga.
