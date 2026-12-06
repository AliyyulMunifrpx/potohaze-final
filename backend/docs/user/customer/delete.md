# DELETE /api/customers/:id

**Auth**: cookie. **Plan**: butuh trial / PRO aktif.

| Query | Keterangan |
|---|---|
| `force=true` | hapus walau klien sudah punya booking |

Tanpa `force`, klien yang sudah punya booking ditolak: `409 CUSTOMER_HAS_BOOKINGS` dengan `details: { booking_count }`. Dengan `force`, klien terhapus tapi booking-nya **tetap ada** (`customer_id` jadi `null`, nama / WA / asal klien di booking tetap karena salinan). FE sebaiknya konfirmasi dulu.

Response: `{ "data": "OK" }`. Error: `404 CUSTOMER_NOT_FOUND`.
