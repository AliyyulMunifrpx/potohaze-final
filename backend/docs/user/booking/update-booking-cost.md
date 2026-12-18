# Update Booking Cost

`PATCH /api/bookings/:id/additional-costs/:costId`

Auth: Bearer token. Butuh trial / PRO aktif.

Ubah harga, catatan, atau (khusus biaya custom) nama biaya tambahan di sebuah booking. `total_price` dihitung ulang otomatis. Mengubah biaya yang sudah ada **nggak butuh PRO**.

## Request

Path:

| Param | Tipe | Keterangan |
| --- | --- | --- |
| `id` | string (ULID) | id booking |
| `costId` | uuid | `additional_costs[].id` di detail booking (bukan `additional_cost_id`) |

Body (JSON), minimal satu field:

| Field | Tipe | Aturan |
| --- | --- | --- |
| `price` | number | rupiah bulat, 0–500.000.000 |
| `note` | string / null | max 1000; kosong atau null menghapus catatan |
| `name` | string | 1–100. **Hanya biaya custom** (`is_custom: true`, termasuk baris yang jenis master-nya sudah dihapus); untuk biaya yang masih tertaut ke master ditolak `400 NAME_NOT_EDITABLE` |

```json
{ "price": 75000 }
```

## Response sukses

`200 OK` — `{ "data": <Booking detail> }` (lihat [overview](overview.md#objek)).

## Error

| Status | Code | Kapan |
| --- | --- | --- |
| 400 | pesan validasi | Body kosong / nggak valid |
| 400 | `NAME_NOT_EDITABLE` | `name` dikirim untuk biaya yang masih tertaut ke master (seluruh request ditolak) |
| 404 | `BOOKING_ADDITIONAL_COST_NOT_FOUND` | Biaya nggak ada di booking ini (atau booking bukan milik user) |
| 400 | `TOTAL_PRICE_TOO_LARGE` | Total baru melebihi batas |
| 403 | `PLAN_NOT_SELECTED` / `TRIAL_EXPIRED` / `PLAN_EXPIRED` | Akun nggak boleh menulis |
