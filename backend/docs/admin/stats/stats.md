# Stats

`GET /api/admin/stats`

Auth: Bearer token, role `SUPER_ADMIN`

Ringkasan jumlah pengguna (hanya role `USER`).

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
    "total_users": 42,
    "active_users": 40,
    "inactive_users": 2,
    "new_last_30_days": 12,
    "logged_in_last_30_days": 25
  }
}
```

| Field                    | Arti                                             |
| ------------------------ | ------------------------------------------------ |
| `total_users`            | Semua pengguna                                   |
| `active_users`           | `is_active = true`                               |
| `inactive_users`         | Yang di-suspend                                  |
| `new_last_30_days`       | Terdaftar (login pertama) dalam 30 hari terakhir |
| `logged_in_last_30_days` | Pernah login dalam 30 hari terakhir              |

## Error

| Status | Pesan                                | Kapan                |
| ------ | ------------------------------------ | -------------------- |
| 401    | `Unauthorized` / `Token tidak valid` | Token hilang/expired |
| 403    | `Forbidden`                          | Bukan `SUPER_ADMIN`  |

## Catatan frontend

- Cocok untuk kartu ringkasan di dashboard super admin.
