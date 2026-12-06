# GET /api/customers/:id

**Auth**: cookie. **Plan**: tidak dicek.

```json
{
  "data": {
    "id": "uuid", "name": "Siti Aminah", "whatsapp": "081234567890", "email": "siti@mail.com",
    "instagram": "siti.foto", "address": "Jl. Mawar 1", "source": "Instagram",
    "organization": "UGM", "note": "Suka foto outdoor",
    "created_at": "...", "updated_at": "...",
    "stats": {
      "booking_count": 3,
      "first_booking_at": "2026-01-01T00:00:00.000Z",
      "last_booking_at": "2026-03-01T00:00:00.000Z",
      "total_billed": 3000000,
      "total_paid": 1500000
    },
    "bookings": [
      { "id": "ulid", "status": "CONFIRMED", "session_type": "Wisuda", "package_name": "Paket A", "start_at": "...", "total_price": 2000000 }
    ]
  }
}
```

- `total_billed` = jumlah `total_price` booking klien ini **tanpa** yang `CANCELLED`. `total_paid` = semua pembayaran yang tercatat di booking klien ini.
- `bookings`: 20 terbaru (urut `start_at` menurun). Detail lengkap tiap booking lewat `GET /api/bookings/:id`.

Error: `400` id bukan UUID, `404 CUSTOMER_NOT_FOUND`.
