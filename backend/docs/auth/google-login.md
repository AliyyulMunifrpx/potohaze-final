# POST /api/auth/google

Login atau daftar dengan ID token Google. **Auth**: tidak ada (butuh cookie `google_nonce` dari [google-nonce.md](google-nonce.md)).

## Body

| Field        | Tipe   | Wajib | Keterangan                                                                |
| ------------ | ------ | ----- | ------------------------------------------------------------------------- |
| `credential` | string | ya    | ID token (JWT) dari callback Google Identity Services, maks 4096 karakter |

## Response 200

Token masuk ke cookie `access_token` / `refresh_token` (httpOnly), body hanya data user (bentuk sama dengan login email):

```json
{
  "data": {
    "user": {
      "id": "uuid",
      "name": "Budi Santoso",
      "email": "budi@gmail.com",
      "role": "USER",
      "is_active": true,
      "business_name": null,
      "plan": "NONE",
      "trial_ends_at": null,
      "pro_ends_at": null,
      "created_at": "..."
    }
  }
}
```

Cookie `google_nonce` dihapus di setiap percobaan (berhasil maupun gagal), jadi sekali pakai.

Akun baru: `plan: "NONE"` → arahkan ke pilih trial / masukkan token, sama seperti daftar email. Email yang sudah terdaftar via email/password langsung masuk ke akun yang sama.

## Error

| Status | Code                                                                                                     |
| ------ | -------------------------------------------------------------------------------------------------------- |
| 400    | `GOOGLE_NONCE_MISSING`, pesan validasi                                                                   |
| 401    | `GOOGLE_LOGIN_FAILED`                                                                                    |
| 403    | `EMAIL_NOT_VERIFIED`, `GOOGLE_LOGIN_NOT_ALLOWED` (super admin), `ACCOUNT_DISABLED`, `ORIGIN_NOT_ALLOWED` |
| 502    | `AUTH_PROVIDER_ERROR`                                                                                    |

Daftar lengkap + aksi FE: [google-overview.md](google-overview.md).
