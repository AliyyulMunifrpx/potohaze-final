# Update User Status

`PATCH /api/admin/users/:id/status`

Auth: Bearer token, role `SUPER_ADMIN`

Aktifkan / nonaktifkan (suspend) pengguna. User nonaktif nggak bisa login, refresh, maupun akses endpoint apa pun.

## Request

Header:

```
Authorization: Bearer <access_token>
```

Path:

| Param | Tipe          | Keterangan                    |
| ----- | ------------- | ----------------------------- |
| `id`  | string (uuid) | `id` user (bukan id Supabase) |

Body (JSON):

| Field       | Tipe    | Wajib | Aturan                                    |
| ----------- | ------- | ----- | ----------------------------------------- |
| `is_active` | boolean | ya    | `false` = suspend, `true` = aktifkan lagi |

```json
{ "is_active": false }
```

## Response sukses

`200 OK`

```json
{
  "data": {
    "id": "b3f1c2e4-8a55-4c1e-9d0a-2f7a1c9e1111",
    "name": "Budi Santoso",
    "email": "budi@example.com",
    "role": "USER",
    "is_active": false,
    "business_name": "Budi Photography",
    "last_login_at": "2026-11-24T14:10:00.000Z",
    "created_at": "2026-11-24T13:05:00.000Z"
  }
}
```

## Error

| Status | Pesan                                  | Kapan                                       |
| ------ | -------------------------------------- | ------------------------------------------- |
| 400    | pesan Joi                              | `id` bukan uuid / `is_active` bukan boolean |
| 400    | `Super admin tidak bisa dinonaktifkan` | Target role `SUPER_ADMIN`                   |
| 401    | `Unauthorized` / `Token tidak valid`   | Token hilang/expired                        |
| 403    | `Forbidden`                            | Bukan `SUPER_ADMIN`                         |
| 404    | `User tidak ditemukan`                 | `id` nggak ada                              |

## Catatan frontend

- Beri konfirmasi dialog sebelum suspend.
- Setelah sukses, invalidate query list users dan stats.
- User yang sedang login saat di-suspend akan kena 403 "Akun dinonaktifkan" di request berikutnya.
