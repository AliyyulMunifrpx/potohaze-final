# Update Chat Template

`PATCH /api/chat-templates/:id`

Auth: Cookie sesi (login). Butuh trial / PRO aktif.

Ubah template milik user. Kirim hanya field yang berubah.

## Request

Path: `id` (uuid template).

Body (JSON), minimal satu field: `kind`, `name`, `body`, `is_active`, `sort_order` (aturan sama seperti [create](create-chat-template.md)). `body` yang dikirim divalidasi ulang placeholder-nya.

```json
{ "name": "Minta DP (baru)", "is_active": false }
```

## Response sukses

`200 OK` — `{ "data": <Template> }` (lihat [overview](overview.md#objek-template)).

## Error

| Status | Code                                                   | Kapan                                                       |
| ------ | ------------------------------------------------------ | ----------------------------------------------------------- |
| 400    | pesan validasi                                         | Body kosong / nggak valid                                   |
| 400    | `CHAT_TEMPLATE_UNKNOWN_PLACEHOLDER`                    | Ada `{nama}` yang tidak dikenal                             |
| 403    | `CHAT_TEMPLATE_READONLY`                               | Template bawaan nggak bisa diubah; salin jadi template baru |
| 404    | `CHAT_TEMPLATE_NOT_FOUND`                              | Nggak ada / milik user lain                                 |
| 403    | `PLAN_NOT_SELECTED` / `TRIAL_EXPIRED` / `PLAN_EXPIRED` | Akun nggak boleh menulis                                    |
