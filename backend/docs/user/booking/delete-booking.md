# Delete Booking

`DELETE /api/bookings/:id`

Auth: Bearer token. Butuh trial / PRO aktif.

Hapus booking beserta biaya tambahan dan workflow-nya. **Booking yang sudah punya pembayaran nggak bisa dihapus** (itu catatan keuangan), ubah status jadi `CANCELLED` saja.

## Request

Path: `id` (ULID).

## Response sukses

`200 OK`

```json
{ "data": "OK" }
```

## Error

| Status | Code | Kapan |
| --- | --- | --- |
| 400 | pesan validasi | `id` bukan ULID |
| 404 | `BOOKING_NOT_FOUND` | Booking nggak ada / bukan milik user |
| 409 | `BOOKING_HAS_PAYMENTS` | Sudah ada pembayaran |
| 403 | `PLAN_NOT_SELECTED` / `TRIAL_EXPIRED` / `PLAN_EXPIRED` | Akun nggak boleh menulis |

## Catatan frontend

- Beri dialog konfirmasi. Untuk `BOOKING_HAS_PAYMENTS`, tawarkan "Batalkan booking" (`PATCH` status `CANCELLED`).
- Untuk akun trial, menghapus booking mengosongkan satu slot dari batas 3 booking (yang dihitung jumlah booking yang ada).
