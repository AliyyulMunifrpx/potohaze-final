# GET /api/booking-requests/:id

**Auth**: cookie. **Plan**: semua. Respons: satu item (bentuk sama dengan [list](requests-list.md)).

| Status | Kode |
|---|---|
| 400 | id bukan ULID |
| 404 | `BOOKING_REQUEST_NOT_FOUND` (termasuk milik akun lain) |
