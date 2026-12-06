# Logout

`POST /api/auth/logout`

Auth: Bearer token

Cabut session user di Supabase.

## Request

Header:

```
Authorization: Bearer <access_token>
```

Tanpa body.

## Response sukses

`200 OK`

```json
{ "data": "OK" }
```

## Error

| Status | Pesan | Kapan |
| --- | --- | --- |
| 401 | `Unauthorized` / `Token tidak valid` | Token hilang/expired |
| 400 | pesan dari Supabase | Gagal mencabut session |

## Catatan frontend

- Logout ini **global**: session di semua device ikut keluar.
- Apa pun hasilnya (termasuk 401 karena token expired), hapus `access_token` dan `refresh_token` lokal lalu arahkan ke login.
