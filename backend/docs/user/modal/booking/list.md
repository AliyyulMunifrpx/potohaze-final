# GET /api/bookings/:id/modal

**Auth**: cookie. Selalu boleh.

Daftar modal booking + ringkasan keuntungan.

Response 200:

```json
{
  "data": {
    "items": [
      { "id": "uuid", "name": "Uang bensin", "amount": 50000, "order": 1 },
      { "id": "uuid", "name": "Sewa kostum", "amount": 100000, "order": 2 }
    ],
    "summary": { "total_price": 500000, "total_modal": 150000, "profit": 350000 }
  }
}
```

`profit` bisa negatif kalau `total_modal` > `total_price` (rugi). Lihat [overview](../overview.md#keuntungan).

Error: `404 BOOKING_NOT_FOUND`, `400` (id bukan ULID).
