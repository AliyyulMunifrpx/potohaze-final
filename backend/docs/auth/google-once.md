# POST /api/auth/google/nonce

Siapkan nonce untuk satu percobaan login Google. Panggil **sebelum** `google.accounts.id.initialize`. Tanpa body, tanpa auth.

Backend membuat nonce acak, menyimpan versi mentahnya di cookie `google_nonce` (httpOnly, SameSite=Lax, 5 menit), dan mengembalikan **hash SHA-256**-nya untuk diberikan ke Google. Nonce mentah tidak pernah sampai ke JavaScript.

## Response 200

```json
{
  "data": {
    "nonce": "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08"
  }
}
```

Header `Cache-Control: no-store`. Tiap panggilan menghasilkan nonce baru dan menimpa cookie sebelumnya.
