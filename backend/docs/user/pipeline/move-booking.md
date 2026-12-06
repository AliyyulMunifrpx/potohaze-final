# PUT /api/pipeline/bookings/:id/stage

**Auth**: cookie. **Plan**: trial / PRO aktif (tulis).

Pindahkan booking ke tahap lain (drop kartu di kolom lain). Boleh loncat atau mundur.

## Body

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `workflow_id` | uuid atau `null` | ya | tahap tujuan. `null` = tandai **semua tahap selesai** ("Selesai") |
| `tz` | string | tidak | zona IANA untuk menghitung `days_left` di response (kirim sama dengan `GET`) |

## Apa yang terjadi di data

Pindah = mengubah `finish_at` tahap-tahap booking itu (tahap sekarang = tahap pertama yang belum selesai):

| Gerakan | Efek |
|---|---|
| **Maju** (tujuan setelah tahap sekarang), mis. 1 → 3 | tahap sebelum tujuan yang belum selesai ditandai selesai (`finish_at` = sekarang; yang sudah punya `finish_at` tidak ditimpa). Tahap tujuan dibuka kembali (`finish_at` = null). Tahap sesudahnya dibiarkan |
| **Mundur** (tujuan sebelum tahap sekarang, atau booking sudah selesai semua), mis. 3 → 1 | tahap tujuan **dan semua tahap sesudahnya** dibuka kembali (`finish_at` = null) |
| Tahap yang sama | tidak ada perubahan (`moved: false`) |
| `workflow_id: null` | semua tahap yang belum selesai ditandai selesai |

Setelah tahap berubah, status booking ikut disesuaikan ([aturan](overview.md#selesai--booking-completed)): semua tahap selesai -> `COMPLETED`, tahap dibuka lagi pada booking `COMPLETED` -> `CONFIRMED`. Perubahan tahap dan status dalam satu transaksi dan booking dikunci selama itu, jadi dua perubahan bersamaan (dua tab) nggak membuat status nggak cocok dengan tahapnya. Booking `COMPLETED` boleh dipindah (itulah cara membatalkan "Selesai").

Semua perubahan dalam satu transaksi. Hasilnya langsung terlihat di [`GET /api/pipeline`](get-pipeline.md), di form workflow booking, dan di halaman tracking klien (tahap yang jadi "sedang dikerjakan" ikut berubah).

Perhatian untuk UI: **mundur menghapus tanggal selesai** tahap yang dibuka kembali. Pertimbangkan konfirmasi saat user menyeret kartu ke belakang.

## Response 200

```json
{ "data": {
  "moved": true,
  "booking_status": "CONFIRMED",
  "finished_at": null,
  "workflow": { "id": "uuid", "name": "Cetak", "order": 3 },
  "card": {
    "booking_id": "01J...",
    "workflow_booking_id": "uuid",
    "name": "Andi",
    "deadline": "2026-12-04T05:00:00.000Z",
    "days_left": 3,
    "is_overdue": false
  }
} }
```

- `booking_status`: status booking sesudah dipindah (`COMPLETED` kalau semua tahap selesai).
- `workflow`: tahap booking sekarang; `null` kalau semua tahap selesai (`card.workflow_booking_id` juga `null`, deadline `null`). Saat itu `finished_at` berisi waktu selesai (untuk kartu di kolom "Selesai"), selain itu `null`.
- `card`: kartu untuk kolom baru, bentuknya sama dengan item di GET, supaya FE bisa mengganti state tanpa memuat ulang.
- Kalau gagal, FE mengembalikan kartu ke kolom asal.

## Error

| Status | Code |
|---|---|
| 404 | `BOOKING_NOT_FOUND`, `WORKFLOW_NOT_FOUND`, `WORKFLOW_BOOKING_NOT_FOUND` |
| 409 | `BOOKING_CANCELLED` |
| 400 | pesan validasi Joi |
| 403 | `PLAN_*` |
