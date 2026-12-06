# Get Booking

`GET /api/bookings/:id`

Auth: cookie. Selalu boleh (termasuk akun expired).

Detail satu booking beserta biaya tambahan, `paid`, sisa tagihan: `remaining` (total), `remaining_dp`, `remaining_installment` (lihat [payment](payment-overview.md#sisa-tagihan)), serta `total_modal` dan `profit` (lihat [modal](../modal/overview.md#keuntungan)).

## Request

Path:

| Param | Tipe                       | Keterangan |
| ----- | -------------------------- | ---------- |
| `id`  | string (ULID, 26 karakter) | id booking |

## Response sukses

`200 OK` — `{ "data": <Booking detail> }` (lihat [overview](overview.md#objek)).

## Error

| Status | Code                | Kapan                                |
| ------ | ------------------- | ------------------------------------ |
| 400    | pesan validasi      | `id` bukan ULID                      |
| 404    | `BOOKING_NOT_FOUND` | Booking nggak ada / bukan milik user |
