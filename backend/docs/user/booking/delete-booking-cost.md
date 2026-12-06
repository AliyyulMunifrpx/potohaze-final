# Delete Booking Cost

`DELETE /api/bookings/:id/additional-costs/:costId`

Auth: Bearer token. Butuh trial / PRO aktif.

Hapus satu biaya tambahan dari booking. `total_price` dihitung ulang otomatis.

## Request

Path:

| Param | Tipe | Keterangan |
| --- | --- | --- |
| `id` | string (ULID) | id booking |
| `costId` | uuid | `additional_costs[].id` di detail booking |

## Response sukses

`200 OK` — `{ "data": <Booking detail> }` (lihat [overview](overview.md#objek)).

## Error

| Status | Code | Kapan |
| --- | --- | --- |
| 400 | pesan validasi | `id` / `costId` format salah |
| 404 | `BOOKING_ADDITIONAL_COST_NOT_FOUND` | Biaya nggak ada di booking ini (atau booking bukan milik user) |
| 403 | `PLAN_NOT_SELECTED` / `TRIAL_EXPIRED` / `PLAN_EXPIRED` | Akun nggak boleh menulis |
