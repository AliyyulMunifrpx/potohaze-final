# Create Booking

`POST /api/bookings`

Auth: cookie. Semua akun boleh, tapi jumlah booking aktif dibatasi menurut plan (lihat [kuota plan](../plan/quota.md)).

Bikin booking baru. Harga paket di-snapshot, `total_price` dihitung server, workflow dan checklist template user otomatis dibuatkan, dan data klien disimpan / dipakai ulang di daftar klien (dalam satu transaksi).

## Request

Body (JSON):

| Field                  | Tipe     | Wajib         | Aturan                                                                                                                                                                                             |
| ---------------------- | -------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `customer_id`          | uuid     | lihat catatan | klien yang sudah ada (milik user)                                                                                                                                                                  |
| `name`                 | string   | lihat catatan | max 100. Hanya untuk klien baru; `""` / `null` dianggap tidak dikirim                                                                                                                              |
| `whatsapp`             | string   | lihat catatan | 8–20 karakter: angka, spasi, `-`, boleh diawali `+`                                                                                                                                                |
| `client_source`        | string   | lihat catatan | max 100                                                                                                                                                                                            |
| `status`               | string   | tidak         | default `INQUIRY`                                                                                                                                                                                  |
| `package_id`           | uuid     | ya            | paket milik user, harus aktif                                                                                                                                                                      |
| `number_of_people`     | number   | ya            | bilangan bulat ≥ 1                                                                                                                                                                                 |
| `session_type`         | string   | ya            | max 100                                                                                                                                                                                            |
| `university_or_agency` | string   | ya            | max 150                                                                                                                                                                                            |
| `start_at`             | ISO date | ya            | -                                                                                                                                                                                                  |
| `end_at`               | ISO date | ya            | harus setelah `start_at`                                                                                                                                                                           |
| `location`             | string   | ya            | max 255                                                                                                                                                                                            |
| `photographer_name`    | string   | ya            | max 100                                                                                                                                                                                            |
| `editor_name`          | string   | ya            | max 100                                                                                                                                                                                            |
| `note`                 | string   | tidak         | max 5000, boleh kosong / null                                                                                                                                                                      |
| `deadline`             | ISO date | ya            | harus **setelah** `end_at` (sama persis dengan `end_at` ditolak)                                                                                                                                   |
| `additional_costs`     | array    | tidak         | maks 50, jenis biaya nggak boleh dobel                                                                                                                                                             |
| `modal_items`          | array    | tidak         | maks 100. **Nggak dikirim** = template modal disalin dengan nominal bawaan. **Dikirim** (termasuk `[]`) = daftar ini yang dipakai. Lihat [Modal saat membuat booking](#modal-saat-membuat-booking) |

**Data klien: pilih salah satu.**

- Klien sudah ada: kirim `customer_id` saja. `name`, `whatsapp`, `client_source` **dilarang** dikirim bersamaan (400); nilainya diambil dari data klien. Data klien harus punya nomor WA dan asal klien (kalau belum: `CUSTOMER_INCOMPLETE`).
- Lewat nomor WA: kirim `whatsapp` + `client_source`. Nomor dinormalisasi (`+62 812-...` -> `0812...`), lalu dicari di daftar klien:
  - **Nomor sudah dimiliki klien**: klien itu dipakai (datanya nggak ditimpa) dan nama booking **otomatis nama klien**. `name` **dilarang** dikirim, kapan pun, termasuk kalau isinya sama dengan nama klien (`400 BOOKING_NAME_FORBIDDEN`, `details: { customer_id, customer_name }`). Frontend: setelah user mengisi nomor WA, cari klien dengan nomor itu (`GET /api/customers?search=<nomor>`), kalau ada tampilkan namanya (read-only) dan jangan kirim `name`.
  - **Nomor belum ada**: `name` wajib (`400 NAME_REQUIRED`), klien baru dibuat. Klien baru ikut kuota klien plan (`CUSTOMER_LIMIT_REACHED`).

Booking menyimpan **salinan** nama, WA, dan asal klien, jadi mengubah data klien nggak mengubah booking lama. Lihat [customer](../customer/overview.md).

Item `additional_costs`: `{ "additional_cost_id": uuid, "price": number, "note": string? }`

```json
{
  "name": "Budi Santoso",
  "whatsapp": "0812-3456-7890",
  "client_source": "Instagram",
  "package_id": "7b1f6a0e-5c2d-4f0a-9d53-1a2b3c4d5e6f",
  "number_of_people": 5,
  "session_type": "Wisuda",
  "university_or_agency": "UGM",
  "start_at": "2026-12-10T01:00:00Z",
  "end_at": "2026-12-10T03:00:00Z",
  "location": "Kampus UGM",
  "photographer_name": "Hann",
  "editor_name": "Rina",
  "deadline": "2026-12-20T00:00:00Z",
  "additional_costs": [
    {
      "additional_cost_id": "5e4d3c2b-1a0f-4e9d-8c7b-6a5f4e3d2c1b",
      "price": 50000
    }
  ]
}
```

## Modal saat membuat booking

`modal_items` opsional. Item: `{ "name": string (1–150), "amount": integer (0 – 500.000.000) }`, keduanya wajib.

| Yang dikirim        | Hasil                                                                                                                            |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Field **nggak ada** | Template modal ([modal](../modal/overview.md)) disalin apa adanya, nominal bawaan                                                |
| `[]`                | Booking tanpa modal (template **tidak** disalin)                                                                                 |
| Daftar item         | Daftar itu **menggantikan** salinan template. Item yang nggak dikirim = nggak masuk booking. Urutan disimpan sesuai urutan kirim |

Aturan:

- Nama dicocokkan dengan template **tanpa beda huruf besar / kecil dan spasi di pinggir**. Kalau cocok, itu dianggap salinan template: nominal boleh diubah, dan nama yang disimpan = **nama di template**. Kalau nggak cocok, itu **item custom** dengan nama sesuai kiriman (di-trim).
- Nama kembar boleh. Tiap item yang dikirim memakai satu item template bernama sama (template yang punya dua "Bensin" boleh dikirim dua "Bensin"). Item "Bensin" berikutnya yang melebihi jumlah di template dihitung custom.
- **Kuota plan**: item custom sama dengan menambah modal custom ke booking. Akun free **tidak boleh** (`403 MODAL_LIMIT_REACHED`), trial dan PRO tanpa batas. Akun free tetap boleh mengubah nominal dan menghapus item dari template.
- Nominal tanpa batas terhadap harga booking; modal lebih besar dari harga membuat `profit` negatif (rugi) dan tetap diterima.
- **Atomik.** Booking, klien baru (kalau dibuat lewat nomor WA), dan semua item modal dibuat dalam satu transaksi. Kalau ada yang ditolak (termasuk kuota modal), **tidak ada** yang terbentuk: tidak ada booking, klien, maupun modal. Aman di-retry.

## Response sukses

`201 Created` — `{ "data": <Booking detail> }` (lihat [overview](overview.md#objek)).

## Error

| Status | Code                        | Kapan                                                                                                                                                                       |
| ------ | --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 400    | pesan validasi              | Field salah / kurang, atau field terlarang (`total_price`, `package_price`, `user_id`) dikirim                                                                              |
| 404    | `CUSTOMER_NOT_FOUND`        | `customer_id` nggak ada / bukan milik user                                                                                                                                  |
| 400    | `CUSTOMER_INCOMPLETE`       | Data klien belum lengkap (`details.missing`: `whatsapp` / `source`)                                                                                                         |
| 404    | `PACKAGE_NOT_FOUND`         | Paket nggak ada / bukan milik user                                                                                                                                          |
| 400    | `PACKAGE_INACTIVE`          | Paket nonaktif                                                                                                                                                              |
| 404    | `ADDITIONAL_COST_NOT_FOUND` | Ada `additional_cost_id` yang bukan milik user                                                                                                                              |
| 400    | `DUPLICATE_ADDITIONAL_COST` | Jenis biaya dobel                                                                                                                                                           |
| 400    | `TOTAL_PRICE_TOO_LARGE`     | Total melebihi batas                                                                                                                                                        |
| 400    | `INVALID_DEADLINE`          | `deadline` sama dengan atau sebelum `end_at`. `details: { end_at, deadline }`                                                                                               |
| 400    | `BOOKING_NAME_FORBIDDEN`    | Nomor WA sudah dimiliki klien tapi `name` dikirim. `details: { customer_id, customer_name }`                                                                                |
| 400    | `NAME_REQUIRED`             | Nomor WA belum ada di daftar klien dan `name` kosong                                                                                                                        |
| 403    | `BOOKING_LIMIT_REACHED`     | Akun free sudah punya 3 booking aktif (semua status kecuali `CANCELLED`). `details: { resource: "booking", limit: 3, plan: "FREE" }`                                        |
| 400    | pesan validasi              | `modal_items` salah: bukan array, > 100 item, `name` kosong / hilang, `amount` hilang / negatif / desimal / > 500.000.000, atau ada field lain                              |
| 403    | `MODAL_LIMIT_REACHED`       | Akun free mengirim item modal yang namanya **nggak ada di template**. `details: { resource: "booking_modal_item", limit: 0, plan: "FREE" }`. Booking dan klien tidak dibuat |
| 403    | `CUSTOMER_LIMIT_REACHED`    | Klien baru akan dibuat tapi akun free sudah punya 3 klien. Booking dan klien tidak dibuat                                                                                   |

## Catatan frontend

- Di form: pilih klien dari daftar (`customer_id`) atau isi lewat nomor WA. Jangan kirim dua-duanya.
- Kalau nomor WA sudah milik klien, nama jadi read-only dan `name` tidak dikirim. Menghapus booking **tidak** menghapus klien, jadi kuota klien tidak ikut kosong.
- `deadline` harus setelah `end_at`; validasi di form biar user nggak menunggu error dari server.
- Harga paket jangan dikirim, cukup `package_id`. Total yang ditampilkan di form hanya perkiraan, nilai pastinya ada di respons.
- Waktu (`start_at`, `end_at`, `deadline`) wajib pakai offset zona waktu (`Z` atau `+07:00`), tampilkan sesuai zona waktu akun.
- Modal: panggil `GET /api/modal-template`, tampilkan sebagai form yang sudah terisi (nama + nominal bawaan), lalu kirim **satu** request `POST /api/bookings` dengan `modal_items` berisi apa yang tampil di form. Jangan bikin booking dulu lalu mengubah modal lewat request kedua. Kalau user nggak menyentuh bagian modal, boleh nggak kirim `modal_items` sama sekali (template disalin).
- Akun free: kunci nama item (hanya nominal yang bisa diubah, item boleh dihapus) dan sembunyikan tombol "tambah item"; item di luar template ditolak server.
