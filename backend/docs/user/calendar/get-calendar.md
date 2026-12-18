# GET /api/calendar

Daftar kejadian dalam satu rentang waktu, untuk tampilan kalender: sesi foto, deadline booking, dan deadline tiap tahap workflow. Backend mengembalikan satu daftar datar urut waktu; **frontend yang mengelompokkan per tanggal** sesuai zona waktu user (WIB/WITA/WIT), lihat [datetime-timezone.md](../general/datetime-timezone.md).

**Auth**: cookie. **Plan**: tidak dicek (read-only, akun expired tetap bisa lihat).

## Query

| Param               | Tipe              | Wajib | Keterangan                                                   |
| ------------------- | ----------------- | ----- | ------------------------------------------------------------ |
| `from`              | ISO 8601 + offset | ya    | awal rentang (inklusif)                                      |
| `to`                | ISO 8601 + offset | ya    | akhir rentang (inklusif), harus > `from`                     |
| `include_cancelled` | boolean           | tidak | default `false`; `true` = ikut tampilkan booking `CANCELLED` |

Maksimal rentang **62 hari** (cukup untuk tampilan bulan 6 minggu).

Contoh, bulan Desember 2026 di WIB (`+` di-encode `%2B`, axios `params` otomatis):

```
GET /api/calendar?from=2026-12-01T00:00:00%2B07:00&to=2026-12-31T23:59:59.999%2B07:00
```

Kalau kalender menampilkan hari dari bulan sebelum/sesudahnya (grid 6 minggu), kirim `from` = hari pertama grid, `to` = akhir hari terakhir grid.

## Jenis kejadian (`type`)

| type                | Sumber                         | `start_at` / `end_at`        | `done`                        |
| ------------------- | ------------------------------ | ---------------------------- | ----------------------------- |
| `SESSION`           | sesi foto booking              | jam mulai / jam selesai sesi | status booking `COMPLETED`    |
| `BOOKING_DEADLINE`  | `deadline` booking             | deadline / `null`            | status booking `COMPLETED`    |
| `WORKFLOW_DEADLINE` | `deadline` satu tahap workflow | deadline / `null`            | tahap sudah punya `finish_at` |

- Sesi yang berlangsung beberapa hari muncul selama **beririsan** dengan rentang, termasuk yang mulai sebelum `from`. FE yang menggambar span-nya per hari.
- Tahap workflow yang `deadline`-nya kosong tidak muncul.
- Booking `CANCELLED` (dan tahap-tahapnya) disembunyikan kecuali `include_cancelled=true`.
- Urutan: `start_at`, lalu `SESSION` → `BOOKING_DEADLINE` → `WORKFLOW_DEADLINE`, lalu urutan tahap.
- Pembayaran tidak ikut ditampilkan.

## Response 200

```json
{
  "data": [
    {
      "id": "session:01JABCDEFGHJKMNPQRSTVWXYZ0",
      "type": "SESSION",
      "start_at": "2026-12-12T01:00:00.000Z",
      "end_at": "2026-12-12T05:00:00.000Z",
      "done": false,
      "booking": {
        "id": "01JABCDEFGHJKMNPQRSTVWXYZ0",
        "name": "Budi",
        "status": "CONFIRMED",
        "session_type": "Wisuda",
        "location": "Kampus UGM"
      },
      "workflow": null
    },
    {
      "id": "workflow:3f1c…",
      "type": "WORKFLOW_DEADLINE",
      "start_at": "2026-12-13T09:00:00.000Z",
      "end_at": null,
      "done": false,
      "booking": {
        "id": "01JABC…",
        "name": "Budi",
        "status": "CONFIRMED",
        "session_type": "Wisuda",
        "location": "Kampus UGM"
      },
      "workflow": {
        "id": "uuid-tahap",
        "name": "Editing",
        "workflow_booking_id": "3f1c…",
        "finish_at": null
      }
    }
  ]
}
```

- `id` unik per kejadian, aman dipakai sebagai `key` React. Formatnya `session:<bookingId>`, `booking-deadline:<bookingId>`, `workflow:<workflowBookingId>`.
- `workflow` hanya terisi untuk `WORKFLOW_DEADLINE`. `workflow.name` = nama tahap **di booking itu** (nama khusus kalau diganti, atau nama tahap custom). Untuk tahap custom `workflow.id` = `null` (tidak ada template); pakai `workflow_booking_id` untuk mengenali tahapnya. Urutan antar tahap mengikuti urutan di booking. `workflow_booking_id` dipakai untuk menandai selesai lewat `PATCH /api/bookings/:id/workflows/:workflowBookingId` (isi `finish_at`).
- Klik kejadian → buka detail booking dengan `booking.id`.

## Pengelompokan per tanggal di FE

```js
const key = (iso, tz) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date(iso)); // "2026-12-13"

const byDay = {};
for (const e of events) (byDay[key(e.start_at, tz)] ??= []).push(e);
```

Untuk `SESSION` multi-hari, loop dari tanggal `start_at` sampai `end_at` dan masukkan ke tiap hari.

## Error

| Status | Code                               | Keterangan                                                         |
| ------ | ---------------------------------- | ------------------------------------------------------------------ |
| 400    | `CALENDAR_RANGE_TOO_LARGE`         | `details.max_days` = 62                                            |
| 400    | pesan validasi                     | `from` / `to` kosong, tanpa offset zona waktu, atau `to` <= `from` |
| 401    | `UNAUTHORIZED` / `SESSION_EXPIRED` | belum login / session habis                                        |
