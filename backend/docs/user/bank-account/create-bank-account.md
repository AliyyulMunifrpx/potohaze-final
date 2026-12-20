# Create Bank Account

`POST /api/bank-accounts`

Auth: Cookie sesi (login). tidak Butuh trial / PRO aktif.

## Request

Body (JSON):

| Field | Tipe | Wajib | Aturan |
| --- | --- | --- | --- |
| `bank_name` | string | ya | 1–50 karakter (mis. `BCA`, `DANA`) |
| `account_number` | string | ya | 3–34 karakter: huruf, angka, spasi, titik, strip |
| `account_name` | string | ya | 1–100 karakter (atas nama) |
| `sort_order` | integer | tidak | 0–9999, default 0 |

```json
{ "bank_name": "BCA", "account_number": "1234567890", "account_name": "Hann" }
```

## Response sukses

`201 Created` — `{ "data": <Rekening> }` (lihat [overview](overview.md#objek-rekening)).

## Error

| Status | Code | Kapan |
| --- | --- | --- |
| 400 | pesan validasi | Body nggak valid |
| 400 | `BANK_ACCOUNT_LIMIT_REACHED` | Sudah 15 rekening; `details.max` |
| 403 | `PLAN_NOT_SELECTED` / `TRIAL_EXPIRED` / `PLAN_EXPIRED` | Akun nggak boleh menulis |
