# GET /api/pipeline

**Auth**: cookie. **Plan**: tidak dicek.

Semua tahap workflow beserta booking di tiap tahap, dalam satu panggilan. Filter dilakukan di FE.

## Query

| Param | Wajib | Keterangan |
|---|---|---|
| `tz` | tidak | nama zona IANA (mis. `Asia/Makassar`) untuk menghitung `days_left`. Default: zona akun, lalu `Asia/Jakarta` |

## Response 200

```json
{ "data": {
  "timezone": "Asia/Jakarta",
  "today": "2026-12-01",
  "columns": [
    {
      "workflow": { "id": "uuid", "name": "Seleksi", "order": 1 },
      "count": 2,
      "bookings": [
        {
          "booking_id": "01J...",
          "workflow_booking_id": "uuid",
          "name": "Andi",
          "deadline": "2026-12-03T05:00:00.000Z",
          "days_left": 2,
          "is_overdue": false
        },
        { "booking_id": "01J...", "workflow_booking_id": "uuid", "name": "Budi", "deadline": null, "days_left": null, "is_overdue": false }
      ]
    },
    { "workflow": { "id": "uuid", "name": "Editing", "order": 2 }, "count": 0, "bookings": [] }
  ],
  "finished": {
    "count": 42,
    "bookings": [
      { "booking_id": "01J...", "name": "Citra", "finished_at": "2026-12-04T03:10:00.000Z" }
    ]
  }
} }
```

- `columns`: semua workflow user, urut `order`, **termasuk yang kosong**. User tanpa workflow: `[]`.
- `bookings` per kolom: deadline terdekat di atas, yang belum punya deadline di bawah.
- `name`: nama pembooking (`booking.name`). `deadline`: deadline tahap kolom itu (UTC ISO). `days_left` / `is_overdue`: lihat [overview](overview.md#deadline-dan-sisa-hari).
- `finished` = kolom "Selesai" ([overview](overview.md#selesai--booking-completed)). `bookings`: booking `COMPLETED` yang tahap terakhirnya selesai dalam **7 hari terakhir**, **maksimal 10**, paling baru dulu. `finished_at` = waktu tahap terakhir selesai. `count` = **total semua** booking `COMPLETED` milik user (bukan cuma yang tampil). Kartu ini bisa digeser ke kolom tahap lewat [move-booking.md](move-booking.md).
- Kolom tahap hanya berisi booking `PENDING_DP` / `CONFIRMED` ([overview](overview.md#booking-yang-tampil)).

## Error

`400` kalau `tz` bukan zona IANA yang valid atau ada query asing.
