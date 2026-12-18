# Add Booking Cost

`POST /api/bookings/:id/additional-costs`

Auth: Bearer token. Butuh trial / PRO aktif untuk menulis. Biaya **custom** (`name`) khusus trial / PRO.

Tambah satu biaya tambahan ke booking. `total_price` dihitung ulang otomatis. Dua bentuk, **tepat salah satu**:

- **Dari master**: kirim `additional_cost_id` (jenis biaya milik user, [master](../additional-cost/list-additional-costs.md)). Satu jenis hanya sekali per booking. **Namanya disalin ke booking ini** (snapshot): mengganti nama / menghapus jenis di master nanti nggak mengubah baris ini.
- **Custom**: kirim `name` (biaya khusus booking ini, nggak masuk master). Boleh lebih dari satu per booking, nama yang sama juga boleh.

## Request

Path: `id` (ULID booking).

Body (JSON):

| Field | Tipe | Wajib | Aturan |
| --- | --- | --- | --- |
| `additional_cost_id` | uuid | salah satu | jenis biaya milik user |
| `name` | string | salah satu | 1–100 karakter (spasi pinggir dibuang). Biaya custom |
| `price` | number | ya | rupiah bulat, 0–500.000.000 |
| `note` | string | tidak | max 1000, boleh kosong / null |

```json
{ "additional_cost_id": "5e4d3c2b-1a0f-4e9d-8c7b-6a5f4e3d2c1b", "price": 50000, "note": "10 lembar 4R" }
```

```json
{ "name": "Sewa kostum", "price": 120000, "note": "toga" }
```

## Response sukses

`201 Created` — `{ "data": <Booking detail> }` dengan `total_price` dan `additional_costs` terbaru (lihat [overview](overview.md#objek)). Biaya custom tampil dengan `additional_cost_id: null` dan `is_custom: true`.

## Error

| Status | Code | Kapan |
| --- | --- | --- |
| 400 | pesan validasi | Body nggak valid, `additional_cost_id` dan `name` dikirim bersamaan, atau keduanya kosong |
| 404 | `BOOKING_NOT_FOUND` | Booking nggak ada / bukan milik user |
| 403 | `PRO_REQUIRED` | Biaya custom (`name`) dari akun yang bukan trial / PRO aktif |
| 404 | `ADDITIONAL_COST_NOT_FOUND` | Jenis biaya nggak ada (termasuk yang sudah dihapus) / bukan milik user |
| 409 | `ADDITIONAL_COST_ALREADY_ADDED` | Jenis biaya (master) itu sudah ada di booking |
| 400 | `TOO_MANY_ADDITIONAL_COSTS` | Booking sudah punya 50 biaya (`details.max`) |
| 400 | `TOTAL_PRICE_TOO_LARGE` | Total baru melebihi batas |
| 403 | `PLAN_NOT_SELECTED` / `TRIAL_EXPIRED` / `PLAN_EXPIRED` | Akun nggak boleh menulis |
