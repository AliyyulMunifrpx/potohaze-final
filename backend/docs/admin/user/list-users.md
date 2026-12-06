# List Users

`GET /api/admin/users`

Auth: Bearer token, role `SUPER_ADMIN`

Daftar pengguna (hanya role `USER`, super admin tidak ikut), terbaru dulu.

## Request

Header:

```
Authorization: Bearer <access_token>
```

Query:

| Param    | Tipe   | Wajib | Default | Aturan                                                                   |
| -------- | ------ | ----- | ------- | ------------------------------------------------------------------------ |
| `page`   | number | tidak | 1       | min 1                                                                    |
| `limit`  | number | tidak | 20      | 1–100                                                                    |
| `search` | string | tidak | -       | cocok ke `name`, `email`, `business_name` (tidak peka huruf besar/kecil) |

Contoh: `GET /api/admin/users?page=1&limit=20&search=budi`

## Response sukses

`200 OK`

```json
{
  "data": [
    {
      "id": "b3f1c2e4-8a55-4c1e-9d0a-2f7a1c9e1111",
      "name": "Budi Santoso",
      "email": "budi@example.com",
      "role": "USER",
      "is_active": true,
      "business_name": "Budi Photography",
      "last_login_at": "2026-11-24T14:10:00.000Z",
      "created_at": "2026-11-24T13:05:00.000Z"
    }
  ],
  "paging": { "page": 1, "limit": 20, "total": 42, "total_pages": 3 }
}
```

- `last_login_at` bernilai `null` kalau belum pernah login.

## Error

| Status | Pesan                                | Kapan                                |
| ------ | ------------------------------------ | ------------------------------------ |
| 400    | pesan Joi                            | Query tidak valid (mis. `limit=500`) |
| 401    | `Unauthorized` / `Token tidak valid` | Token hilang/expired                 |
| 403    | `Forbidden`                          | Bukan `SUPER_ADMIN`                  |

## Catatan frontend

- Hanya user yang sudah verifikasi email dan pernah login yang muncul di daftar ini (data user dibuat saat login pertama).
- Debounce input `search` (±400 ms) sebelum request.
