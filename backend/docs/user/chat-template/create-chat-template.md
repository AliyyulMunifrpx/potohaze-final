# Create Chat Template

`POST /api/chat-templates`

Auth: Cookie sesi (login). Butuh trial / PRO aktif.

Bikin template milik user.

## Request

Body (JSON):

| Field        | Tipe    | Wajib | Aturan                                                                                 |
| ------------ | ------- | ----- | -------------------------------------------------------------------------------------- |
| `kind`       | string  | ya    | jenis template (`DP_REQUEST`, `FOLLOW_UP`, dst; lihat [placeholders](placeholders.md)) |
| `name`       | string  | ya    | 1–100 karakter                                                                         |
| `body`       | string  | ya    | 1–2000 karakter, boleh baris baru; placeholder harus dikenal                           |
| `is_active`  | boolean | tidak | default `true`                                                                         |
| `sort_order` | integer | tidak | 0–9999, default 0                                                                      |

```json
{
  "kind": "DP_REQUEST",
  "name": "Minta DP",
  "body": "Halo {panggilan}, untuk mengamankan jadwal {tanggal} mohon DP {dp} ke:\n{rekening}"
}
```

## Response sukses

`201 Created` — `{ "data": <Template> }` (lihat [overview](overview.md#objek-template)).

## Error

| Status | Code                                                   | Kapan                                                          |
| ------ | ------------------------------------------------------ | -------------------------------------------------------------- |
| 400    | pesan validasi                                         | Body nggak valid                                               |
| 400    | `CHAT_TEMPLATE_UNKNOWN_PLACEHOLDER`                    | Ada `{nama}` yang tidak dikenal; `details.unknown` = daftarnya |
| 400    | `CHAT_TEMPLATE_LIMIT_REACHED`                          | Sudah 50 template; `details.max`                               |
| 403    | `PLAN_NOT_SELECTED` / `TRIAL_EXPIRED` / `PLAN_EXPIRED` | Akun nggak boleh menulis                                       |
