# Me

`GET /api/users/me`

Auth: Bearer token

Ambil data user yang sedang login. Dipakai saat app dibuka ulang untuk cek session dan role.

## Request

Header:

```
Authorization: Bearer <access_token>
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
    "is_active": true,
    "business_name": "Budi Photography",
    "created_at": "2026-11-24T13:05:00.000Z"
       "auth": {
      "has_password": true,
      "has_google": true,
      "can_change_password": true,
      "can_change_email": false
    }
  }
}
```

## Error

| Status | Pesan                                | Kapan                 |
| ------ | ------------------------------------ | --------------------- |
| 401    | `Unauthorized` / `Token tidak valid` | Token hilang/expired  |
| 403    | `Email belum diverifikasi`           | Akun belum verifikasi |
| 403    | `Akun dinonaktifkan`                 | Akun di-suspend       |

## Catatan frontend

- `email` selalu mengikuti Supabase (kalau user ganti email, data ini ikut berubah di request berikutnya).
- Cocok dipakai sebagai query `useQuery(["me"])` dan sumber data role untuk route guard.
