# Get Report

`GET /api/reports`

Auth: cookie. Boleh untuk semua akun (free, trial, PRO, expired): hanya membaca, nggak kena kuota plan.

Laporan usaha untuk **satu periode**: uang masuk, penjualan dan keuntungan, perbandingan dengan periode sebelumnya, klien, rincian (paket, jenis sesi, asal klien, klien teratas, biaya tambahan, modal), dan data grafik tren. Semua angka dihitung di backend dari data saat ini, nggak ada snapshot.

## Request

Query:

| Param | Tipe | Wajib | Aturan |
| --- | --- | --- | --- |
| `from` | `YYYY-MM-DD` | bersama `to` | tanggal **lokal** awal periode (ikut dihitung). Harus tanggal kalender valid (`2026-02-30` ditolak) |
| `to` | `YYYY-MM-DD` | bersama `from` | tanggal lokal akhir periode (**ikut dihitung**, jadi `from=to` = laporan satu hari) |
| `tz` | string | tidak | zona IANA, menimpa `user.timezone` |

- `from` dan `to` harus dikirim **berdua** atau **tidak sama sekali**. Tidak dikirim = **bulan kalender berjalan** (tanggal 1 sampai akhir bulan, menurut zona waktu user).
- `to` nggak boleh sebelum `from`. Maksimal **366 hari**.
- Zona waktu: `?tz=` > `user.timezone` > `Asia/Jakarta`. Semua batas hari dan bulan mengikuti zona ini: periode dimulai pukul 00:00 `from` dan berakhir tepat sebelum 00:00 hari setelah `to` (di zona itu). Contoh: sesi 1 Des 00:30 WIB masuk Desember walaupun di UTC masih 30 Nov.

## Dua dasar hitung (penting dipahami)

Laporan memakai dua dasar yang **sengaja berbeda**:

| | Dasar | Pertanyaan yang dijawab |
| --- | --- | --- |
| **Uang masuk** (`cash`) | tanggal pembayaran (`payment_at`) | "Berapa uang yang benar-benar masuk periode ini?" |
| **Penjualan** (`sales`, rincian, klien, tren `revenue` / `profit`) | **jadwal sesi** (`start_at`) booking | "Berapa nilai dan keuntungan booking yang sesinya di periode ini?" |

Karena dasarnya beda, **uang masuk ≠ penjualan**: DP booking Desember bisa dibayar November (masuk di uang masuk November, tapi booking-nya penjualan Desember). Itu normal. Penjualan memakai jadwal sesi (bukan tanggal booking dibuat) karena modal (bensin, tiket, dst) terjadi saat sesi. Kartu "booking bulan ini" di dashboard memakai tanggal dibuat; kalau mau menyamakan, ubah `REPORT_SALES_BY` di `config/report.js`.

Yang dihitung **penjualan**: booking berstatus `PENDING_DP`, `CONFIRMED`, `COMPLETED` (booking yang sudah pasti, sama dengan piutang di dashboard). `INQUIRY` (belum pasti) dan `CANCELLED` **tidak** masuk penjualan. Booking yang jadwalnya di periode tapi belum terjadi (mis. akhir bulan) tetap masuk, karena ini nilai booking pada periode itu.

## Response sukses

`200 OK`

```json
{
  "data": {
    "period": {
      "from": "2026-12-01",
      "to": "2026-12-31",
      "days": 31,
      "timezone": "Asia/Jakarta",
      "starts_at": "2026-11-30T17:00:00.000Z",
      "ends_at": "2026-12-31T17:00:00.000Z",
      "granularity": "day"
    },
    "generated_at": "2026-12-07T03:00:00.000Z",
    "cash": {
      "total": 1600000,
      "payments_count": 4,
      "by_type": {
        "DP": { "count": 2, "amount": 500000 },
        "INSTALLMENT": { "count": 1, "amount": 500000 },
        "FULL": { "count": 1, "amount": 600000 }
      },
      "on_cancelled": 200000
    },
    "sales": {
      "bookings": 3,
      "revenue": 3200000,
      "package_revenue": 3100000,
      "additional_cost_revenue": 100000,
      "modal": 300000,
      "profit": 2900000,
      "margin_percent": 90.6,
      "avg_booking_value": 1066667,
      "paid_to_date": 1900000,
      "outstanding": 1300000
    },
    "bookings": {
      "total": 5,
      "by_status": {
        "INQUIRY": { "count": 1, "total_price": 800000 },
        "PENDING_DP": { "count": 1, "total_price": 800000 },
        "CONFIRMED": { "count": 1, "total_price": 900000 },
        "COMPLETED": { "count": 1, "total_price": 1500000 },
        "CANCELLED": { "count": 1, "total_price": 800000 }
      }
    },
    "comparison": {
      "previous_period": { "from": "2026-10-31", "to": "2026-11-30" },
      "cash": { "current": 1600000, "previous": 1500000, "change_percent": 6.7 },
      "revenue": { "current": 3200000, "previous": 1000000, "change_percent": 220 },
      "profit": { "current": 2900000, "previous": 700000, "change_percent": 314.3 },
      "bookings": { "current": 3, "previous": 1, "change_percent": 200 }
    },
    "clients": { "active": 2, "returning": 1 },
    "breakdown": {
      "by_package": {
        "items": [
          { "name": "Silver", "revenue": 1700000, "bookings": 2, "profit": 1400000 }
        ],
        "others": null
      },
      "by_session_type": { "items": [ { "name": "Wisuda", "revenue": 2400000, "bookings": 2, "profit": 2200000 } ], "others": null },
      "by_client_source": { "items": [ { "name": "Instagram", "revenue": 2400000, "bookings": 2, "profit": 2200000 } ], "others": null },
      "top_clients": {
        "items": [
          { "name": "Andi", "customer_id": "uuid", "revenue": 1700000, "bookings": 2, "profit": 1400000 }
        ],
        "others": null
      },
      "additional_costs": { "items": [ { "name": "Cetak foto", "total": 100000, "bookings": 1 } ], "others": null },
      "modal_items": { "items": [ { "name": "Bensin", "amount": 250000, "bookings": 2 } ], "others": null }
    },
    "trend": [
      { "label": "2026-12-01", "cash_in": 300000, "bookings": 1, "revenue": 900000, "profit": 700000 }
    ]
  }
}
```

### Penjelasan field

**`period`**: `from` / `to` / `days` / `timezone` adalah periode yang dipakai (termasuk saat default bulan berjalan). `starts_at` (inklusif) dan `ends_at` (**eksklusif**, awal hari setelah `to`) adalah batas dalam UTC. `granularity`: `day` kalau `days <= 31`, selain itu `month`.

**`cash`** (uang masuk, dasar `payment_at`):
- `total`: jumlah semua pembayaran bertanggal di periode, **apa pun status booking-nya** (uang yang sudah masuk tetap uang masuk).
- `by_type`: dipecah `DP` / `INSTALLMENT` / `FULL` (selalu ketiganya, `0` kalau kosong). Jumlah `amount` = `total`.
- `on_cancelled`: bagian dari `total` yang masuk di booking yang berstatus `CANCELLED` (mis. DP yang nggak dikembalikan). Sudah **termasuk** di `total`, bukan tambahan.

**`sales`** (penjualan, dasar jadwal sesi):
- `bookings`: jumlah booking penjualan.
- `revenue`: jumlah `total_price` (paket + biaya tambahan). `package_revenue`: jumlah `package_price`. `additional_cost_revenue` = `revenue` - `package_revenue`.
- `modal`: jumlah semua item modal booking-booking itu. `profit` = `revenue` - `modal` (dari harga booking, bukan dari uang yang sudah dibayar; sama dengan `profit` di detail booking). Boleh negatif.
- `margin_percent` = `profit` / `revenue` x 100 (1 desimal); `null` kalau `revenue` 0. `avg_booking_value` = `revenue` / `bookings` dibulatkan; `null` kalau nggak ada booking.
- `paid_to_date`: jumlah pembayaran **sampai sekarang** (bukan hanya di periode) untuk booking-booking itu.
- `outstanding`: yang belum terbayar sampai sekarang = jumlah per booking dari `max(0, total_price - dibayar)`. Kelebihan bayar di satu booking **nggak** menutupi tunggakan booking lain.

**`bookings`**: semua booking yang jadwalnya di periode, **semua status**. `by_status` selalu memuat lima status. `PENDING_DP` + `CONFIRMED` + `COMPLETED` = `sales.bookings` (nilainya = `sales.revenue`). `INQUIRY.total_price` = nilai calon booking yang belum pasti.

**`comparison`**: dibanding periode sebelumnya dengan **jumlah hari sama persis** tepat sebelum `from` (periode 1-31 Des = 31 hari, pembandingnya 31 Okt - 30 Nov, bukan "bulan lalu" kalender). Untuk `cash`, `revenue`, `profit`, `bookings`: `current`, `previous`, `change_percent` (1 desimal; **`null` kalau `previous` 0**; memakai |previous|, jadi dari -100 ke +100 = +200). Tampilkan `null` sebagai "-" / "baru".

**`clients`**: `active` = klien berbeda di booking penjualan periode ini (booking lama tanpa `customer_id` dikelompokkan per nama). `returning` = bagian dari klien aktif yang sudah punya booking penjualan **sebelum** periode (klien repeat).

**`breakdown`**: semua rincian punya bentuk `{ items, others }`.
- `items`: maksimal **10** baris, urut dari nilai terbesar (tie-break jumlah lalu nama A-Z).
- `others`: gabungan baris sisanya (`{ groups, ...angka }`), `null` kalau nggak ada sisa. **Jumlah `items` + `others` selalu sama dengan totalnya**.
- `by_package`, `by_session_type`, `by_client_source`, `top_clients`: `revenue`, `bookings`, `profit` per kelompok. Nama dikelompokkan **tanpa beda huruf besar / kecil dan spasi pinggir** ("Wisuda" dan "wisuda " satu kelompok; nama yang tampil = yang pertama ditemui). Paket dikelompokkan dari **nama paket di booking** (snapshot saat booking dibuat). `top_clients.customer_id` `null` untuk booking lama tanpa klien tertaut.
- `additional_costs`: per jenis biaya tambahan, `total` (jumlah harga) dan `bookings`. Jumlah `total` = `sales.additional_cost_revenue`. Jenis master yang masih ada dikelompokkan per jenis dan tampil dengan **nama terbaru** (mengganti nama jenis nggak memecah riwayat). Biaya custom, termasuk baris yang jenis master-nya sudah dihapus, dikelompokkan per **nama yang tersimpan di booking** (tanpa beda huruf besar / kecil), jadi sesudah sebuah jenis dihapus, barisnya bergabung dengan custom bernama sama dan bisa terpisah dari jenis master baru bernama sama. Jumlah `total` dan `sales.additional_cost_revenue` nggak berubah karena penghapusan.
- `modal_items`: per nama item modal, `amount` dan `bookings`. Jumlah `amount` = `sales.modal`.

**`trend`**: titik grafik, selalu terisi nol untuk hari / bulan tanpa data. `granularity: "day"`: satu titik per hari (`label` = `YYYY-MM-DD`). `"month"`: satu titik per bulan kalender yang tersentuh periode (`label` = `YYYY-MM`; bulan di tepi periode hanya berisi bagian yang masuk periode). `cash_in` per tanggal pembayaran, `bookings` / `revenue` / `profit` per jadwal sesi. Jumlah semua titik = total di `cash` dan `sales`.

## Error

| Status | Code | Kapan |
| --- | --- | --- |
| 400 | pesan validasi | hanya salah satu dari `from` / `to`, format bukan `YYYY-MM-DD`, tanggal kalender nggak valid, `to` sebelum `from`, rentang > 366 hari, `tz` bukan zona IANA, atau parameter lain |
| 401 | `UNAUTHORIZED` / `SESSION_EXPIRED` | Belum login / sesi habis |

## Catatan frontend

- Kirim `from` / `to` sebagai tanggal lokal user (bukan ISO UTC). Preset ("bulan ini", "bulan lalu", "30 hari terakhir", "tahun ini") dihitung di frontend lalu dikirim sebagai `from` / `to`. Tanpa parameter = bulan ini.
- Jelaskan di UI bahwa **Uang masuk** dan **Penjualan** dasarnya beda (tooltip), supaya angkanya nggak dikira salah.
- Tampilkan `comparison.*.change_percent` `null` sebagai "-".
- `outstanding` menurut booking periode itu; daftar klien yang belum lunas ada di dashboard.
