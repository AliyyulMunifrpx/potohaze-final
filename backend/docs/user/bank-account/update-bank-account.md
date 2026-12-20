# Update Bank Account

`PATCH /api/bank-accounts/:id`

Auth: Cookie sesi (login). tidak Butuh trial / PRO aktif.

Ubah rekening. Kirim hanya field yang berubah.

## Request

Path: `id` (uuid rekening). Body, minimal satu field: `bank_name`, `account_number`, `account_name`, `sort_order` (aturan sama seperti [create](create-bank-account.md)).

```json
{ "sort_order": 1 }
```

## Response sukses

`200 OK` — `{ "data": <Rekening> }`

## Error

| Status | Code | Kapan |
| --- | --- | --- |
| 400 | pesan validasi | Body kosong / nggak valid |
| 404 | `BANK_ACCOUNT_NOT_FOUND` | Nggak ada / bukan milik user |
| 403 | `PLAN_NOT_SELECTED` / `TRIAL_EXPIRED` / `PLAN_EXPIRED` | Akun nggak boleh menulis |
