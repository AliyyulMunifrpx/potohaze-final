# Login

`POST /api/auth/login`

Auth: tidak perlu

Login dengan email + password. Login pertama setelah verifikasi otomatis membuat data user di database aplikasi.

## Request

Body (JSON):

| Field      | Tipe   | Wajib | Aturan                           |
| ---------- | ------ | ----- | -------------------------------- |
| `email`    | string | ya    | format email, otomatis lowercase |
| `password` | string | ya    | -                                |

```json
{ "email": "budi@example.com", "password": "rahasia123" }
```

## Response sukses

`200 OK`

```json
{
  "data": {
    "user": {
      "id": "b3f1c2e4-8a55-4c1e-9d0a-2f7a1c9e1111",
      "name": "Budi Santoso",
      "email": "budi@example.com",
      "role": "USER",
      "is_active": true,
      "business_name": "Budi Photography",
      "created_at": "2026-11-24T13:05:00.000Z"
    },
    "session": {
      "access_token": "eyJhbGciOi...",
      "refresh_token": "v1.abc...",
      "expires_in": 3600,
      "expires_at": 1795612345,
      "token_type": "bearer"
    }
  }
}
```

- `user.role`: `"USER"` atau `"SUPER_ADMIN"`.
- `session.expires_in`: umur access token dalam detik (default Supabase biasanya 3600, bisa diubah di dashboard).
- `session.expires_at`: unix timestamp (detik) kapan access token habis.

## Error

| Status | Pesan                       | Kapan                                                             |
| ------ | --------------------------- | ----------------------------------------------------------------- |
| 400    | pesan Joi                   | Validasi gagal                                                    |
| 401    | `Email atau password salah` | Kredensial salah                                                  |
| 403    | `Email belum diverifikasi`  | Akun belum klik link verifikasi                                   |
| 403    | `Akun dinonaktifkan`        | Di-suspend super admin                                            |
| 400    | EMAIL_USES_GOOGLE           | Email itu akun yang hanya login Google, arahkan ke tombol Google. |

## Catatan frontend

- Simpan `access_token` dan `refresh_token`, lalu arahkan berdasarkan `user.role`.
- Untuk 403 "Email belum diverifikasi", tampilkan tombol kirim ulang ([resend-verification](resend-verification.md)).
