# PUT /api/pipeline/bookings/:id/stage

**Auth**: cookie. **Plan**: trial / PRO aktif (tulis).

Pindahkan booking ke tahap lain (drop kartu di kolom lain). Boleh loncat atau mundur.

## Body

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `workflow_id` | uuid atau `null` | ya | id tahap **template** tujuan (kolom). `null` = tandai **semua tahap selesai** ("Selesai"). Tahap custom bukan tujuan |
| `tz` | string | tidak | zona IANA untuk menghitung `days_left` di response (kirim sama dengan `GET`) |

## Apa yang terjadi di data

Pindah = mengubah `finish_at` tahap-tahap booking itu. "Maju", "mundur", dan "tahap sekarang" mengikuti **urutan di booking itu** (termasuk tahap custom), bukan urutan kolom:

| Gerakan | Efek |
|---|---|
| **Maju** (tujuan setelah tahap sekarang), mis. 1 → 3 | tahap sebelum tujuan yang belum selesai ditandai selesai (`finish_at` = sekarang; yang sudah punya `finish_at` tidak ditimpa). Tahap tujuan dibuka kembali (`finish_at` = null). Tahap sesudahnya dibiarkan |
| **Mundur** (tujuan sebelum tahap sekarang, atau booking sudah selesai semua), mis. 3 → 1 | tahap tujuan **dan semua tahap sesudahnya** dibuka kembali (`finish_at` = null) |
| Tahap yang sama | tidak ada perubahan (`moved: false`) |
| `workflow_id: null` | semua tahap yang belum selesai ditandai selesai, **termasuk tahap custom** |

Maju melewati tahap custom ikut menyelesaikannya; mundur ke tahap sebelum tahap custom membukanya lagi. Kartu di kolom "Tahap khusus" boleh diseret ke kolom template di depan maupun di belakangnya; aturannya sama.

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
  "step": { "id": "uuid-workflow-booking", "name": "Cetak", "is_custom": false },
  "card": {
    "booking_id": "01J...",
    "workflow_booking_id": "uuid",
    "name": "Andi",
    "step_name": "Cetak",
    "deadline": "2026-12-04T05:00:00.000Z",
    "days_left": 3,
    "is_overdue": false
  }
} }
```

- `booking_status`: status booking sesudah dipindah (`COMPLETED` kalau semua tahap selesai).
- `step`: tahap sekarang di booking itu (`is_custom` true kalau custom); `null` kalau semua selesai.
- `workflow`: template dari tahap sekarang; `null` kalau semua tahap selesai **atau tahap sekarangnya custom** (kartu pindah ke kolom "Tahap khusus": cek `step.is_custom`) (`card.workflow_booking_id` juga `null`, deadline `null`). Saat itu `finished_at` berisi waktu selesai (untuk kartu di kolom "Selesai"), selain itu `null`.
- `card`: kartu untuk kolom baru, bentuknya sama dengan item di GET, supaya FE bisa mengganti state tanpa memuat ulang.
- Kalau gagal, FE mengembalikan kartu ke kolom asal.

## Error

| Status | Code |
|---|---|
| 404 | `BOOKING_NOT_FOUND`, `WORKFLOW_NOT_FOUND` |
| 409 | `BOOKING_CANCELLED` |
| 409 | `STEP_NOT_IN_BOOKING` (tahap tujuan sudah dihapus dari booking itu; tidak ada yang berubah. FE: "booking ini tidak memiliki tahap ini", kembalikan kartu) |
| 400 | pesan validasi Joi |
| 403 | `PLAN_*` |
