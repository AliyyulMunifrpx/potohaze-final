# GET /api/dashboard

Semua data dashboard user dalam satu request: 6 kartu metrik, grafik pembayaran bulan ini, tugas hari ini, follow up, dan klien belum lunas.

**Auth**: cookie. **Plan**: tidak dicek (read-only, akun expired tetap bisa lihat).

## Query

| Param | Default                          | Keterangan                                                                                                                                                                                                                                                                                |
| ----- | -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tz`  | zona akun user (`user.timezone`) | opsional, menimpa zona akun untuk request ini. Nama zona IANA: `Asia/Jakarta` (WIB), `Asia/Makassar` (WITA), `Asia/Jayapura` (WIT). Menentukan kapan "hari ini" dan "bulan ini" mulai dan berakhir. Nama tidak valid: `400`. Zona akun diatur lewat [update-me.md](../auth/update-me.md). |

## Response 200

```json
{
  "data": {
    "timezone": "Asia/Jakarta",
    "generated_at": "2026-11-29T10:00:00.000Z",
    "metrics": {
      "overdue_tasks": 3,
      "sessions_next_7_days": 7,
      "editing_in_progress": 2,
      "unpaid_bookings": 5,
      "bookings_this_month": 10,
      "total_receivable": 7300000
    },
    "income": {
      "from": "2026-11-01",
      "to": "2026-11-29",
      "total": 4700000,
      "daily": [
        { "date": "2026-11-01", "amount": 500000 },
        { "date": "2026-11-02", "amount": 0 }
      ]
    },
    "tasks_today": {
      "total": 4,
      "items": [
        {
          "type": "WORKFLOW",
          "workflow": "Seleksi",
          "workflow_booking_id": "uuid",
          "booking_id": "ulid",
          "name": "Rina",
          "location": "Kampus UGM",
          "deadline": "2026-11-29T05:00:00.000Z"
        },
        {
          "type": "SESSION",
          "booking_id": "ulid",
          "name": "Rina",
          "location": "Kampus UGM",
          "start_at": "2026-11-29T13:00:00.000Z",
          "end_at": "2026-11-29T15:00:00.000Z",
          "checklist_remaining": 2
        }
      ]
    },
    "follow_ups": {
      "total": 4,
      "items": [
        {
          "booking_id": "ulid",
          "name": "Budi",
          "whatsapp": "081234567890",
          "location": "Studio",
          "status": "CONFIRMED",
          "start_at": "2026-11-30T03:00:00.000Z",
          "days_before": 1
        }
      ]
    },
    "unpaid_clients": {
      "total": 4,
      "items": [
        {
          "customer_id": "uuid",
          "name": "Siti",
          "whatsapp": "081211111111",
          "receivable": 3000000
        }
      ]
    }
  }
}
```

Semua waktu UTC (ISO). Yang bertipe tanggal saja (`income.daily[].date`) sudah dalam zona `tz`. Jumlah uang dalam Rupiah (integer).

## Arti tiap data

| Data                   | Definisi                                                                                                                                                                                                                                                                                                    |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `overdue_tasks`        | tahap workflow yang `deadline`-nya sudah lewat dan belum ditandai selesai (`finish_at` kosong), pada booking yang masih berjalan                                                                                                                                                                            |
| `sessions_next_7_days` | booking yang `start_at`-nya antara **sekarang** dan 7x24 jam lagi (bergulir, bukan per minggu kalender)                                                                                                                                                                                                     |
| `editing_in_progress`  | jumlah **booking** yang sesinya sudah selesai tapi masih punya tahap workflow belum selesai (booking `PENDING_DP` / `CONFIRMED`). Booking tanpa tahap workflow tidak terhitung                                                                                                                              |
| `unpaid_bookings`      | booking dengan `total_price` > total pembayaran                                                                                                                                                                                                                                                             |
| `bookings_this_month`  | booking yang **dibuat** sejak tanggal 1 bulan ini (kalender, bukan 30 hari bergulir), tanpa `CANCELLED`. Akun baru yang mulai tanggal 15 otomatis hanya terhitung sejak itu                                                                                                                                 |
| `total_receivable`     | total sisa tagihan semua booking belum lunas (Rp)                                                                                                                                                                                                                                                           |
| `income`               | pembayaran yang masuk sejak tanggal 1 sampai sekarang, per hari (satu titik per tanggal, termasuk hari tanpa pembayaran). Semua jenis (DP, cicilan, pelunasan); pembayaran bertanggal setelah "sekarang" belum ikut                                                                                         |
| `tasks_today`          | gabungan **sesi pemotretan** hari ini yang belum berakhir (hanya booking `CONFIRMED`) dan **tahap workflow** yang deadline-nya hari ini dan belum selesai; urut waktu, 3 pertama + `total` semuanya                                                                                                         |
| `follow_ups`           | (tiap item membawa `whatsapp` klien booking itu dan `status` booking) booking dengan sesi tepat **H-1, H-3, H-7** (menurut tanggal di zona `tz`); urut H-1 dulu, lalu H-3, lalu H-7 (di dalam H yang sama urut jam). **Semua** yang masuk kriteria dikembalikan (tanpa batas jumlah), `total` = jumlah item |
| `unpaid_clients`       | klien dengan piutang, **terbesar dulu**, 5 pertama + `total` jumlah klien. `receivable` = jumlah sisa tagihan semua booking klien itu. `whatsapp` = nomor klien (lihat Catatan)                                                                                                                             |

### Item `tasks_today`

| `type`     | Field                                                                                                                          |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `SESSION`  | `booking_id`, `name` (klien), `location`, `start_at`, `end_at`, `checklist_remaining` (checklist booking yang belum dicentang) |
| `WORKFLOW` | `workflow` (nama tahap, mis. "Editing"), `workflow_booking_id`, `booking_id`, `name` (klien), `location`, `deadline`           |

### Status booking yang dipakai

| Data                                                       | Status                                                                                                   |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| tugas pemotretan (sesi) hari ini                           | hanya `CONFIRMED` (`INQUIRY` / `PENDING_DP` belum jadi tugas motret)                                     |
| sesi 7 hari, tahap workflow hari ini, follow up, terlambat | `INQUIRY`, `PENDING_DP`, `CONFIRMED` (tidak termasuk `CANCELLED` dan `COMPLETED`, sama seperti kalender) |
| edit berlangsung                                           | `PENDING_DP`, `CONFIRMED`                                                                                |
| belum lunas, piutang                                       | `PENDING_DP`, `CONFIRMED`, `COMPLETED` (`INQUIRY` belum dianggap utang)                                  |
| booking bulan ini                                          | semua kecuali `CANCELLED`                                                                                |
| grafik pembayaran                                          | semua pembayaran tercatat, termasuk dari booking yang dibatalkan (uang yang benar-benar masuk)           |

Daftar status dan batas (3 tugas hari ini, 5 klien belum lunas, H-1/3/7, "booking bulan ini" berdasar `created_at` atau `start_at`) ada di `src/config/dashboard.js`.

## Catatan

- **`whatsapp`** (di `follow_ups.items` dan `unpaid_clients.items`) selalu string dalam format dinormalkan: `+62 812...` / `6281...` jadi `0812...`, spasi dan strip dibuang; nomor luar negeri hanya dibersihkan. FE ubah ke `62...` untuk `wa.me`.
  - `follow_ups`: nomor di booking itu.
  - `unpaid_clients`: nomor di data klien (`customer`) kalau ada; kalau klien belum punya nomor, atau booking lama tanpa klien, dipakai nomor di booking **terbaru** (urut jadwal sesi) milik klien itu.

- Booking lama: booking tanpa `customer_id` (booking lama sebelum modul klien di-backfill) dikelompokkan per nomor WA, jadi tetap muncul di `unpaid_clients`.
- Piutang dihitung di aplikasi dari seluruh booking aktif user (bukan satu query SQL), cukup cepat sampai belasan ribu booking per user. Kalau nanti lambat, pindahkan ke query SQL agregat.
- Respons tidak di-cache (`Cache-Control: no-store`).

## Error

| Status | Code           | Arti                                                            |
| ------ | -------------- | --------------------------------------------------------------- |
| 400    | pesan validasi | `tz` bukan nama zona IANA yang valid / query lain tidak dikenal |
| 401    |                | belum login                                                     |
