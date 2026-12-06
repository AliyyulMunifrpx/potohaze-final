# DELETE /api/workflows/:id

Hapus tahap beserta progresnya di semua booking.

## Query

| Param | Tipe | Default | Keterangan |
|---|---|---|---|
| `force` | boolean | `false` | `true` = hapus walau sudah ada booking yang mengisi `finish_at` |

Tanpa `force`: kalau ada booking yang sudah menandai tahap ini selesai, ditolak. Tahap yang hanya berisi deadline atau masih kosong langsung terhapus.

Setelah tahap dihapus, booking yang sisa tahapnya sudah selesai semua otomatis jadi `COMPLETED` (hanya ke arah selesai; booking `COMPLETED` lain tidak dibuka lagi). Booking yang tidak punya tahap tersisa tidak dianggap selesai.

## Response 200

```json
{ "data": "OK" }
```

## Error

| Status | Code | Keterangan |
|---|---|---|
| 409 | `WORKFLOW_IN_USE` | `details.used_in_bookings` = jumlah booking yang sudah mengisi. Tampilkan konfirmasi, kalau user setuju kirim ulang dengan `?force=true` |
| 404 | `WORKFLOW_NOT_FOUND` | |
| 403 | `PLAN_*` | |
