# Rekening

Rekening bank / e-wallet milik fotografer. Dipakai untuk placeholder `{rekening}` di [template chat](../chat-template/overview.md): satu baris per rekening, mis. `BCA 1234567890 a.n. Hann`.

## Aturan

- Maksimal 10 rekening per user. Urut berdasarkan `sort_order` (kecil dulu), lalu waktu dibuat.
- `account_number` disimpan sebagai teks (angka 0 di depan nggak hilang), 3–34 karakter: huruf, angka, spasi, titik, strip. Nomor e-wallet (DANA, OVO, dst) juga lewat sini.
- Hanya milik sendiri; milik user lain -> `404 BANK_ACCOUNT_NOT_FOUND`.
- Tulis (POST / PATCH / DELETE) butuh trial atau PRO aktif. `GET` selalu boleh.

## Endpoint

| Method | URL                      | Doc                                              |
| ------ | ------------------------ | ------------------------------------------------ |
| GET    | `/api/bank-accounts`     | [list-bank-accounts.md](list-bank-accounts.md)   |
| POST   | `/api/bank-accounts`     | [create-bank-account.md](create-bank-account.md) |
| PATCH  | `/api/bank-accounts/:id` | [update-bank-account.md](update-bank-account.md) |
| DELETE | `/api/bank-accounts/:id` | [delete-bank-account.md](delete-bank-account.md) |

## Objek Rekening

```json
{
  "id": "40000000-0000-4000-8000-000000000001",
  "bank_name": "BCA",
  "account_number": "1234567890",
  "account_name": "Hann",
  "sort_order": 0,
  "created_at": "2026-12-02T01:00:00.000Z",
  "updated_at": "2026-12-02T01:00:00.000Z"
}
```

## Error umum

| Status | Code                               | Arti                                  |
| ------ | ---------------------------------- | ------------------------------------- |
| 401    | `UNAUTHORIZED` / `SESSION_EXPIRED` | belum login / sesi habis              |
| 404    | `BANK_ACCOUNT_NOT_FOUND`           | rekening nggak ada / bukan milik user |
| 400    | `BANK_ACCOUNT_LIMIT_REACHED`       | sudah 10 rekening, `details.max`      |
| 400    | pesan validasi Joi                 | body / param tidak valid              |
