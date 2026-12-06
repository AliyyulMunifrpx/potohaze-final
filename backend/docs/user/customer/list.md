# GET /api/customers

**Auth**: cookie. **Plan**: tidak dicek.

| Query            | Default      | Keterangan                                                                 |
| ---------------- | ------------ | -------------------------------------------------------------------------- |
| `page` / `limit` | 1 / 20       | limit maks 100                                                             |
| `search`         |              | nama, WA (format `+62` juga cocok), Instagram (`@` boleh), email, instansi |
| `source`         |              | asal klien persis sama (tanpa beda huruf besar/kecil)                      |
| `has_booking`    |              | `true` = pernah booking, `false` = belum pernah                            |
| `sort`           | `created_at` | `created_at` \| `name`                                                     |
| `order`          | `desc`       | `asc` \| `desc`                                                            |

```json
{
  "data": [
    {
      "id": "uuid",
      "name": "Siti Aminah",
      "whatsapp": "081234567890",
      "email": "siti@mail.com",
      "instagram": "siti.foto",
      "source": "Instagram",
      "organization": "UGM",
      "created_at": "2026-11-28T10:00:00.000Z",
      "booking_count": 2,
      "last_booking_at": "2026-12-01T01:00:00.000Z"
    }
  ],
  "paging": { "page": 1, "limit": 20, "total": 1, "total_pages": 1 }
}
```

`booking_count` 0 dan `last_booking_at: null` untuk klien yang belum pernah booking. Alamat dan catatan hanya ada di detail.
