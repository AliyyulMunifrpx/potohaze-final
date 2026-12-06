# GET /api/bookings/:id/tracking

**Auth**: cookie. **Plan**: tidak dicek.

Status link tracking satu booking.

```json
{ "data": { "enabled": true, "token": "Xk3v9Qm2...32 karakter" } }
```

Belum pernah dinyalakan: `{ "enabled": false, "token": null }`. Token tetap dikembalikan walau `enabled: false` (link yang sama dipakai lagi kalau dinyalakan).

Error: `400` id bukan ULID, `404 BOOKING_NOT_FOUND` (nggak ada / bukan milik user).
