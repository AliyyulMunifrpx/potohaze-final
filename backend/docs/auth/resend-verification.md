# Resend Verification

`POST /api/auth/resend-verification`

Auth: tidak perlu

Kirim ulang email verifikasi (link lama kadaluarsa / email nggak masuk).

## Request

Body (JSON):

| Field           | Tipe   | Wajib | Aturan                                 |
| --------------- | ------ | ----- | -------------------------------------- |
| `email`         | string | ya    | format email, otomatis lowercase       |
| `captcha_token` | string | ya    | token dari widget Cloudflare Turnstile |

```json
{ "email": "budi@example.com", "captcha_token": "0.AbCd..." }
```

## Response sukses

`200 OK`

```json
{
  "data": {
    "message": "Jika email terdaftar, link verifikasi sudah dikirim"
  }
}
```

## Error

| Status        | Pesan                 | Kapan                                        |
| ------------- | --------------------- | -------------------------------------------- |
| 400           | pesan Joi             | Format email salah                           |
| 400           | `CAPTCHA_REQUIRED`    | `captcha_token` nggak dikirim                |
| 400           | `CAPTCHA_FAILED`      | Token salah / kadaluarsa / sudah dipakai     |
| 503           | `CAPTCHA_UNAVAILABLE` | Cloudflare nggak terjangkau, suruh coba lagi |
| 429 / lainnya | pesan dari Supabase   | Terlalu sering kirim (rate limit)            |

## Catatan frontend

- Respons selalu sama baik email terdaftar atau nggak (sengaja, biar nggak bisa dipakai nebak email). Jangan tampilkan "email tidak ditemukan".
- Kasih cooldown di tombol (mis. 60 detik) supaya nggak kena rate limit.
