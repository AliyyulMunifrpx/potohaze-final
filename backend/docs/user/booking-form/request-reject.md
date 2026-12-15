# POST /api/booking-requests/:id/reject

**Auth**: cookie. **Plan**: semua. Tanpa body.

Respons: item permintaan (status `REJECTED`, `handled_at` terisi). Tidak membuat booking. Notifikasi permintaan ikut ditandai dibaca.

| Status | Kode |
|---|---|
| 404 | `BOOKING_REQUEST_NOT_FOUND` |
| 409 | `REQUEST_NOT_PENDING` |
