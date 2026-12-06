# Add Booking Cost

`POST /api/bookings/:id/additional-costs`

Auth: Bearer token. Butuh trial / PRO aktif.

Tambah satu jenis biaya tambahan ke booking. Satu jenis biaya hanya bisa sekali per booking. `total_price` dihitung ulang otomatis.

## Request

Path: `id` (ULID booking).

Body (JSON):

| Field                | Tipe   | Wajib | Aturan                                                                         |
| -------------------- | ------ | ----- | ------------------------------------------------------------------------------ |
| `additional_cost_id` | uuid   | ya    | jenis biaya milik user ([master](../additional-cost/list-additional-costs.md)) |
| `price`              | number | ya    | rupiah bulat, 0–500.000.000                                                    |
| `note`               | string | tidak | max 1000, boleh kosong / null                                                  |

```json
{
  "additional_cost_id": "5e4d3c2b-1a0f-4e9d-8c7b-6a5f4e3d2c1b",
  "price": 50000,
  "note": "10 lembar 4R"
}
```

## Response sukses

`201 Created` — `{ "data": <Booking detail> }` dengan `total_price` dan `additional_costs` terbaru (lihat [overview](overview.md#objek)).

## Error

| Status | Code                                                   | Kapan                                    |
| ------ | ------------------------------------------------------ | ---------------------------------------- |
| 400    | pesan validasi                                         | Body nggak valid                         |
| 404    | `BOOKING_NOT_FOUND`                                    | Booking nggak ada / bukan milik user     |
| 404    | `ADDITIONAL_COST_NOT_FOUND`                            | Jenis biaya nggak ada / bukan milik user |
| 409    | `ADDITIONAL_COST_ALREADY_ADDED`                        | Jenis biaya itu sudah ada di booking     |
| 400    | `TOTAL_PRICE_TOO_LARGE`                                | Total baru melebihi batas                |
| 403    | `PLAN_NOT_SELECTED` / `TRIAL_EXPIRED` / `PLAN_EXPIRED` | Akun nggak boleh menulis                 |
