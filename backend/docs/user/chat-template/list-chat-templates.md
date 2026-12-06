# List Chat Templates

`GET /api/chat-templates`

Auth: Cookie sesi (login). Selalu boleh.

Template milik user **dan** template bawaan yang aktif, urut `sort_order` lalu nama. Tanpa paging.

## Request

Query:

| Param  | Tipe   | Wajib | Aturan                                       |
| ------ | ------ | ----- | -------------------------------------------- |
| `kind` | string | tidak | salah satu jenis template, mis. `DP_REQUEST` |

Contoh untuk tombol "Minta DP": `GET /api/chat-templates?kind=DP_REQUEST`

## Response sukses

`200 OK` — `{ "data": [<Template>, ...] }` (lihat [overview](overview.md#objek-template)). Template milik user yang nonaktif tetap ikut; template bawaan yang nonaktif tidak.

## Error

| Status | Code           | Kapan                         |
| ------ | -------------- | ----------------------------- |
| 400    | pesan validasi | `kind` bukan jenis yang valid |
