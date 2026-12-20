# Booking, Paket & Biaya Tambahan — Overview

Semua endpoint butuh login (cookie).
Error dikembalikan sebagai **error code** (nilai error-nya persis seperti di tabel di bawah).

| Method | Path                                         | Dokumen                                                                |
| ------ | -------------------------------------------- | ---------------------------------------------------------------------- |
| POST   | `/api/bookings`                              | [create-booking](create-booking.md)                                    |
| GET    | `/api/bookings`                              | [list-bookings](list-bookings.md)                                      |
| GET    | `/api/bookings/:id`                          | [get-booking](get-booking.md)                                          |
| PATCH  | `/api/bookings/:id`                          | [update-booking](update-booking.md)                                    |
| DELETE | `/api/bookings/:id`                          | [delete-booking](delete-booking.md)                                    |
| POST   | `/api/bookings/:id/additional-costs`         | [add-booking-cost](add-booking-cost.md)                                |
| PATCH  | `/api/bookings/:id/additional-costs/:costId` | [update-booking-cost](update-booking-cost.md)                          |
| DELETE | `/api/bookings/:id/additional-costs/:costId` | [delete-booking-cost](delete-booking-cost.md)                          |
| GET    | `/api/packages`                              | [list-packages](../package/list-packages.md)                           |
| POST   | `/api/packages`                              | [create-package](../package/create-package.md)                         |
| GET    | `/api/packages/:id`                          | [get-package](../package/get-package.md)                               |
| PATCH  | `/api/packages/:id`                          | [update-package](../package/update-package.md)                         |
| DELETE | `/api/packages/:id`                          | [delete-package](../package/delete-package.md)                         |
| GET    | `/api/additional-costs`                      | [list-additional-costs](../additional-cost/list-additional-costs.md)   |
| POST   | `/api/additional-costs`                      | [create-additional-cost](../additional-cost/create-additional-cost.md) |
| PATCH  | `/api/additional-costs/:id`                  | [update-additional-cost](../additional-cost/update-additional-cost.md) |
| DELETE | `/api/additional-costs/:id`                  | [delete-additional-cost](../additional-cost/delete-additional-cost.md) |

## Aturan penting

- **Data per user.** Booking, paket, dan biaya tambahan hanya terlihat oleh pemiliknya. `id` milik orang lain sama saja dengan nggak ada (`*_NOT_FOUND`).
- **Plan.** Semua akun boleh baca dan menulis booking. Yang dibatasi hanya jumlah booking baru (lihat Kuota).
- **Kuota.** Akun free (belum pilih plan, atau trial / PRO sudah habis) maksimal **3 booking aktif**: semua status dihitung (`INQUIRY`, `PENDING_DP`, `CONFIRMED`, `COMPLETED`) **kecuali `CANCELLED`**. Menghapus atau membatalkan booking mengosongkan slot. Trial dan PRO tanpa batas. Lewat batas: `403 BOOKING_LIMIT_REACHED` dengan `details: { "resource": "booking", "limit": 3, "plan": "FREE" }`. Kalau plan turun dan booking melebihi batas, booking yang ada tetap bisa dilihat, diedit, dan dihapus; hanya bikin baru yang ditolak. Detail: [kuota plan](../plan/quota.md).
- **`total_price` dihitung server** = `package_price` + jumlah biaya tambahan. Client nggak boleh mengirim `total_price`, `package_price`, atau `user_id` (ditolak 400).
- **Snapshot paket.** Booking menyimpan `package_name` dan `package_price` saat dibuat / saat paket diganti. Mengedit atau menghapus paket nggak mengubah booking lama.
- **Uang** = rupiah bulat, maksimal 500.000.000 per nominal. Kalau total melebihi batas angka database: `TOTAL_PRICE_TOO_LARGE`.
- **Waktu** = ISO 8601 (UTC), mis. `2026-12-10T01:00:00Z`. Tampilkan sebagai WIB / WITA / WIT di frontend.
- **`status`** diubah manual lewat `PATCH`: `INQUIRY`, `PENDING_DP`, `CONFIRMED`, `COMPLETED`, `CANCELLED`. Selain manual, `PENDING_DP` / `CONFIRMED` **otomatis jadi `COMPLETED`** saat semua tahap workflow selesai, dan kembali `CONFIRMED` kalau salah satu tahap dibuka lagi ([aturan](../pipeline/overview.md#selesai--booking-completed)). Kalau status diubah manual jadi `PENDING_DP` / `CONFIRMED` padahal semua tahap sudah selesai, hasilnya langsung `COMPLETED`.
- **Workflow, checklist & modal.** Saat booking dibuat, semua workflow milik user otomatis dibuatkan untuk booking itu (deadline kosong), dan checklist template serta modal template user disalin ke booking.
- **Modal & keuntungan.** Biaya modal per booking (bensin, tiket masuk, sewa kostum, ...) dicatat lewat [modal booking](../modal/overview.md). `profit` = `total_price` - `total_modal`, boleh negatif.
- **Klien.** Booking baru otomatis terhubung ke daftar klien (klien dibuat / dipakai ulang berdasarkan nomor WA), lihat [create-booking](create-booking.md).
- **Gallery.** Link Drive untuk klien memilih foto ada di [gallery](../gallery/overview.md), terpisah dari booking.

## Objek

Booking di list (`GET /bookings`), bersama `metrics` dan `paging`: lihat [list-bookings](list-bookings.md).

```json
{
  "id": "01JD8ZQ4M7K3V9X2T5B6N1C0HW",
  "name": "Budi Santoso",
  "status": "CONFIRMED",
  "start_at": "2026-12-10T01:00:00.000Z",
  "end_at": "2026-12-10T03:00:00.000Z",
  "location": "Kampus UGM",
  "total_price": 350000,
  "payment_status": "UNPAID",
  "total_modal": 120000,
  "profit": 230000
}
```

Booking detail (semua endpoint booking selain list mengembalikan ini):

```json
{
  "id": "01JD8ZQ4M7K3V9X2T5B6N1C0HW",
  "customer_id": "3f6c1d2e-8a4b-4c7d-9e10-2b3c4d5e6f70",
  "name": "Budi Santoso",
  "whatsapp": "081234567890",
  "client_source": "Instagram",
  "status": "CONFIRMED",
  "package_id": "7b1f6a0e-5c2d-4f0a-9d53-1a2b3c4d5e6f",
  "package_name": "Paket Wisuda Silver",
  "package_price": 300000,
  "total_price": 350000,
  "number_of_people": 5,
  "session_type": "Wisuda",
  "university_or_agency": "UGM",
  "start_at": "2026-12-10T01:00:00.000Z",
  "end_at": "2026-12-10T03:00:00.000Z",
  "location": "Kampus UGM",
  "photographer_name": "Hann",
  "editor_name": "Rina",
  "note": null,
  "deadline": "2026-12-20T00:00:00.000Z",
  "created_at": "2026-11-25T08:00:00.000Z",
  "updated_at": "2026-11-25T08:00:00.000Z",
  "additional_costs": [
    {
      "id": "0c9d2f1a-3b4e-4c5d-8e6f-7a8b9c0d1e2f",
      "additional_cost_id": "5e4d3c2b-1a0f-4e9d-8c7b-6a5f4e3d2c1b",
      "is_custom": false,
      "name": "Cetak foto",
      "price": 50000,
      "note": null
    },
    {
      "id": "7b1e0d9c-2a3f-4d5e-9f60-1a2b3c4d5e6f",
      "additional_cost_id": null,
      "is_custom": true,
      "name": "Sewa kostum",
      "price": 120000,
      "note": "toga"
    }
  ],
  "paid": 100000,
  "remaining": 250000,
  "remaining_dp": 0,
  "remaining_installment": 250000,
  "total_modal": 120000,
  "profit": 230000
}
```

- `customer_id` menghubungkan booking ke klien di daftar klien (tautan ke halaman klien); `null` untuk booking lama yang belum di-backfill atau klien yang sudah dihapus. `name` / `whatsapp` / `client_source` adalah salinan saat booking dibuat.
- `package_id` bernilai `null` kalau paketnya sudah dihapus (nama dan harga tetap ada di `package_name` / `package_price`).
- `paid` = jumlah semua pembayaran, `remaining` = `total_price - paid` (negatif berarti kelebihan bayar). `remaining_dp` dan `remaining_installment` memecah sisa itu menjadi sisa DP dan sisa selain DP (lihat [payment](payment-overview.md#sisa-tagihan)).
- `total_modal` = jumlah semua item modal booking, `profit` = `total_price - total_modal` (negatif = rugi). Daftar item modal ada di `GET /api/bookings/:id/modal` ([modal](../modal/overview.md)).
- `additional_costs[].id` dipakai untuk edit / hapus biaya di booking itu (bukan `additional_cost_id`).
- Biaya tambahan ada dua macam: **dari master** (`additional_cost_id` terisi, `is_custom: false`) dan **custom** (`additional_cost_id: null`, `is_custom: true`). Nama **selalu disimpan di baris booking itu** (disalin dari master saat dicatat), jadi mengganti nama atau menghapus jenis di master **tidak mengubah booking lama**. Kalau jenis master dihapus, baris di booking tetap ada dan berubah jadi custom. Custom hanya bisa **ditambah** oleh trial / PRO; yang sudah ada tetap tampil dan bisa diubah / dihapus walau akun turun ke free. Maksimal 50 biaya per booking.

Paket:

```json
{
  "id": "7b1f6a0e-5c2d-4f0a-9d53-1a2b3c4d5e6f",
  "name": "Paket Wisuda Silver",
  "price": 300000,
  "is_active": true,
  "created_at": "2026-11-25T07:00:00.000Z",
  "updated_at": "2026-11-25T07:00:00.000Z",
  "items": [
    {
      "id": "a1b2c3d4-0000-4000-8000-000000000001",
      "name": "Foto 20 lembar",
      "note": null,
      "is_active": true
    }
  ]
}
```

Biaya tambahan (master): `{ "id": "5e4d3c2b-1a0f-4e9d-8c7b-6a5f4e3d2c1b", "name": "Cetak foto" }`

## Daftar error code

| Status | Code                                | Arti                                                                          | Aksi frontend                                          |
| ------ | ----------------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------ |
| 404    | `BOOKING_NOT_FOUND`                 | Booking nggak ada / bukan milik user                                          | Kembali ke daftar                                      |
| 404    | `CUSTOMER_NOT_FOUND`                | `customer_id` nggak ada / bukan milik user                                    | Refresh daftar klien                                   |
| 400    | `CUSTOMER_INCOMPLETE`               | Data klien belum punya WA / asal klien                                        | Lengkapi data klien                                    |
| 404    | `PACKAGE_NOT_FOUND`                 | Paket nggak ada / bukan milik user                                            | Refresh daftar paket                                   |
| 400    | `PACKAGE_INACTIVE`                  | Paket nonaktif, nggak bisa dipilih                                            | Pilih paket lain                                       |
| 404    | `ADDITIONAL_COST_NOT_FOUND`         | Jenis biaya tambahan nggak ada                                                | Refresh daftar biaya                                   |
| 404    | `BOOKING_ADDITIONAL_COST_NOT_FOUND` | Biaya itu nggak ada di booking ini                                            | Refresh booking                                        |
| 409    | `ADDITIONAL_COST_ALREADY_ADDED`     | Jenis biaya (master) itu sudah ada di booking                                 | Edit yang sudah ada                                    |
| 403    | `PRO_REQUIRED`                      | Menambah biaya custom (`name`) dari akun free                                 | Tawarkan upgrade, atau pakai jenis dari master         |
| 400    | `TOO_MANY_ADDITIONAL_COSTS`         | Booking sudah punya 50 biaya (`details.max`)                                  | Hapus yang nggak perlu                                 |
| 400    | `NAME_NOT_EDITABLE`                 | Mengirim `name` untuk biaya yang masih tertaut ke master (`is_custom: false`) | Nama hanya bisa diubah untuk biaya custom              |
| 400    | `DUPLICATE_ADDITIONAL_COST`         | Jenis biaya dobel di request create                                           | Gabungkan                                              |
| 400    | `INVALID_TIME_RANGE`                | Jam selesai <= jam mulai                                                      | Perbaiki form                                          |
| 400    | `TOTAL_PRICE_TOO_LARGE`             | Total melebihi batas angka                                                    | Kurangi nominal                                        |
| 409    | `BOOKING_HAS_PAYMENTS`              | Sudah ada pembayaran, nggak bisa dihapus                                      | Ubah status jadi `CANCELLED`                           |
| 403    | `BOOKING_LIMIT_REACHED`             | Kuota booking aktif akun free habis                                           | Ajak hapus / batalkan booking atau upgrade             |
| 403    | `CUSTOMER_LIMIT_REACHED`            | Bikin booking dengan klien baru, kuota klien akun free habis                  | Pilih klien yang sudah ada, hapus klien, atau upgrade  |
| 400    | `INVALID_DEADLINE`                  | `deadline` sama dengan / sebelum `end_at`                                     | Tandai field deadline                                  |
| 400    | `BOOKING_NAME_FORBIDDEN`            | `name` dikirim padahal klien sudah ada                                        | Jangan kirim `name`, tampilkan `details.customer_name` |
| 400    | `NAME_REQUIRED`                     | Nomor WA baru tapi `name` kosong                                              | Minta user mengisi nama                                |
| 400    | pesan validasi                      | Body / query nggak valid                                                      | Tampilkan di form                                      |
