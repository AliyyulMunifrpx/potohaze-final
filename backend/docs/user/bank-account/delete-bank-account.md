# Delete Bank Account

`DELETE /api/bank-accounts/:id`

Auth: Cookie sesi (login). tidak Butuh trial / PRO aktif.

## Request

Path: `id` (uuid rekening).

## Response sukses

`200 OK` — `{ "data": "OK" }`

Pesan yang sudah dikirim nggak berubah; hanya render berikutnya yang tidak memuat rekening ini.

## Error

| Status | Code | Kapan |
| --- | --- | --- |
| 400 | pesan validasi | `id` bukan uuid |
| 404 | `BANK_ACCOUNT_NOT_FOUND` | Nggak ada / bukan milik user |
| 403 | `PLAN_NOT_SELECTED` / `TRIAL_EXPIRED` / `PLAN_EXPIRED` | Akun nggak boleh menulis |
