# List Bank Accounts

`GET /api/bank-accounts`

Auth: Cookie sesi (login). Selalu boleh.

Semua rekening milik user, urut `sort_order` lalu waktu dibuat. Tanpa paging.

## Response sukses

`200 OK` — `{ "data": [<Rekening>, ...] }` (lihat [overview](overview.md#objek-rekening)). Array kosong kalau belum ada; FE bisa mengajak user mengisi rekening sebelum memakai template dengan `{rekening}`.

## Error

| Status | Code                               | Kapan                    |
| ------ | ---------------------------------- | ------------------------ |
| 401    | `UNAUTHORIZED` / `SESSION_EXPIRED` | Belum login / sesi habis |
