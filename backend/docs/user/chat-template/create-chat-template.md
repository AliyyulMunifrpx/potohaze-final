# Create Chat Template

`POST /api/chat-templates`

Auth: Cookie sesi (login). Semua akun boleh, dibatasi kuota plan (free 7 template, trial / PRO 100).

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

| Status | Code                                | Kapan                                                                                                                                                                                                                   |
| ------ | ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 400    | pesan validasi                      | Body nggak valid                                                                                                                                                                                                        |
| 400    | `CHAT_TEMPLATE_UNKNOWN_PLACEHOLDER` | Ada `{nama}` yang tidak dikenal; `details.unknown` = daftarnya                                                                                                                                                          |
| 403    | `CHAT_TEMPLATE_LIMIT_REACHED`       | Kuota template habis. `details: { resource: "chat_template", limit, plan }` (`limit` 7 untuk `FREE`, 100 untuk `PRO` / trial). Dihitung dari template milik user, aktif maupun nonaktif; template bawaan nggak dihitung |
