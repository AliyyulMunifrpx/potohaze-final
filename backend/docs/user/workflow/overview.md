# Workflow (tahap pengerjaan)

Workflow = daftar tahap kerja milik tiap user, misalnya _Seleksi foto → Editing → Cetak → Pengiriman_. Tiap booking punya satu baris progres per tahap: `deadline` dan `finish_at`.

Ada **dua level**:

| Level             | Endpoint                      | Fungsi                                                                                             |
| ----------------- | ----------------------------- | -------------------------------------------------------------------------------------------------- |
| Template (master) | `/api/workflows`              | daftar & urutan tahap bawaan. Disalin ke **booking baru**                                          |
| Per booking       | `/api/bookings/:id/workflows` | isi deadline / selesai, dan **ubah tahap khusus booking itu** (tambah, hapus, ganti nama, urutkan) |

## Template vs tahap booking

Saat booking dibuat, semua tahap template **disalin** ke booking itu (beserta urutannya). Sesudah itu daftar tahap booking berdiri sendiri:

| Yang diubah                                                       | Efek                                                                                                                                                                 |
| ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Template: tambah tahap                                            | masuk **paling akhir** di tiap booking yang masih berjalan (bukan `CANCELLED` / `COMPLETED`), setelah tahap custom                                                   |
| Template: ganti nama                                              | ikut berubah di booking yang **belum** mengganti nama tahap itu                                                                                                      |
| Template: ubah urutan                                             | hanya berlaku untuk **booking baru**. Booking lama tidak ikut (urutannya sudah disalin). **FE perlu menampilkan pemberitahuan** saat user mengurutkan ulang template |
| Template: hapus tahap                                             | hilang dari semua booking. Tahap custom tidak ikut terhapus                                                                                                          |
| Booking: hapus / ganti nama / urutkan ulang / tambah tahap custom | hanya booking itu. Template dan booking lain tidak berubah                                                                                                           |

Dua macam tahap di sebuah booking:

| Macam                       | `is_custom` | `workflow`                             | `name`                                                       |
| --------------------------- | ----------- | -------------------------------------- | ------------------------------------------------------------ |
| Dari template               | `false`     | objek template (`id`, `name`, `order`) | nama template, atau nama khusus kalau diganti di booking itu |
| Custom (khusus booking itu) | `true`      | `null`                                 | nama yang diisi user                                         |

Yang dipakai FE untuk tampil: **`name`** (sudah menggabungkan keduanya) dan **`order`** (urutan di booking itu; **bukan** `workflow.order`).

## Aturan

- Tahap template bersifat per user (user lain tidak bisa lihat / ubah).
- Template: `order` diatur server, tahap baru ada di urutan terakhir. Maksimal **30** tahap per user (`WORKFLOW_LIMIT_REACHED`).
- Per booking: maksimal **50** tahap termasuk custom (`TOO_MANY_STEPS`).
- **Tahap sekarang** di sebuah booking = tahap pertama (menurut `order` di booking itu) yang belum selesai. Mengisi `finish_at` pada tahap yang lebih jauh ikut menyelesaikan tahap sebelumnya ([detail](booking-workflows.md#lompat-tahap)); urutannya urutan di booking itu, termasuk tahap custom.
- Hapus tahap template: kalau sudah ada booking yang mengisi `finish_at` pada tahap itu, ditolak (`WORKFLOW_IN_USE`) kecuali `?force=true`. Dengan `force`, tahap beserta progresnya di semua booking ikut terhapus (tahap custom tidak).
- Status booking mengikuti tahap: semua tahap selesai (termasuk custom) -> `COMPLETED` ([aturan](../pipeline/overview.md#selesai--booking-completed)). Tahap custom yang belum selesai menahan booking agar tidak `COMPLETED`.
- `deadline` / `finish_at` wajib pakai offset zona waktu, lihat [datetime-timezone.md](../general/datetime-timezone.md).
- Link Drive untuk klien memilih foto dikelola di [gallery](../gallery/overview.md), per booking.
- Detail booking (`GET /bookings/:id`) **tidak** menyertakan tahap; ambil lewat `GET /bookings/:id/workflows`.

## Plan

`GET` boleh selama login. Tulis butuh trial atau PRO aktif (`PLAN_NOT_SELECTED`, `TRIAL_EXPIRED`, `PLAN_EXPIRED`). Tahap tidak dihitung ke batas trial.

Fitur tahap khusus booking **hanya trial / PRO** (`403 PRO_REQUIRED` untuk akun free):

| Aksi                                                                          | Free  | Trial / PRO |
| ----------------------------------------------------------------------------- | ----- | ----------- |
| Tambah tahap custom                                                           | tidak | ya          |
| Hapus tahap **dari template** di satu booking                                 | tidak | ya          |
| Ganti nama tahap **dari template** di satu booking                            | tidak | ya          |
| Urutkan ulang tahap booking                                                   | tidak | ya          |
| Ubah / hapus tahap **custom** yang sudah ada (misalnya sesudah turun ke free) | ya    | ya          |
| Ubah `deadline` / `finish_at`                                                 | ya    | ya          |

## Endpoint

| Method | URL                                              | Doc                                                                                                      |
| ------ | ------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| GET    | `/api/workflows`                                 | [list-workflows.md](list-workflows.md)                                                                   |
| POST   | `/api/workflows`                                 | [create-workflow.md](create-workflow.md)                                                                 |
| PATCH  | `/api/workflows/:id`                             | [update-workflow.md](update-workflow.md)                                                                 |
| PUT    | `/api/workflows/order`                           | [reorder-workflows.md](reorder-workflows.md)                                                             |
| DELETE | `/api/workflows/:id`                             | [delete-workflow.md](delete-workflow.md)                                                                 |
| GET    | `/api/bookings/:id/workflows`                    | [booking-workflows.md](booking-workflows.md)                                                             |
| POST   | `/api/bookings/:id/workflows`                    | [booking-workflows.md](booking-workflows.md#post-apibookingsidworkflows--tambah-tahap-custom)            |
| PUT    | `/api/bookings/:id/workflows/order`              | [booking-workflows.md](booking-workflows.md#put-apibookingsidworkflowsorder--urutkan-ulang)              |
| PATCH  | `/api/bookings/:id/workflows/:workflowBookingId` | [booking-workflows.md](booking-workflows.md#patch-apibookingsidworkflowsworkflowbookingid)               |
| DELETE | `/api/bookings/:id/workflows/:workflowBookingId` | [booking-workflows.md](booking-workflows.md#delete-apibookingsidworkflowsworkflowbookingid--hapus-tahap) |

## Error code

| Status | Code                         | Arti                                                                 |
| ------ | ---------------------------- | -------------------------------------------------------------------- |
| 404    | `WORKFLOW_NOT_FOUND`         | tahap template tidak ada / bukan milik user                          |
| 404    | `BOOKING_NOT_FOUND`          | booking tidak ada / bukan milik user                                 |
| 404    | `WORKFLOW_BOOKING_NOT_FOUND` | baris tahap tidak ada di booking itu                                 |
| 400    | `WORKFLOW_LIMIT_REACHED`     | `details: { max: 30 }`                                               |
| 400    | `WORKFLOW_ORDER_MISMATCH`    | daftar id reorder template tidak sama persis dengan tahap milik user |
| 400    | `TOO_MANY_STEPS`             | booking sudah punya 50 tahap, `details: { max: 50 }`                 |
| 400    | `STEP_ORDER_MISMATCH`        | daftar id urutan booking tidak sama persis dengan tahap booking itu  |
| 400    | `STEP_NAME_REQUIRED`         | tahap custom tidak boleh dikosongkan namanya (`name: null`)          |
| 403    | `PRO_REQUIRED`               | aksi khusus trial / PRO (tabel di atas)                              |
| 409    | `WORKFLOW_IN_USE`            | `details: { used_in_bookings }`                                      |
| 409    | `BOOKING_CANCELLED`          | tidak bisa menambah tahap ke booking yang dibatalkan                 |
| 400    | pesan validasi Joi           | body / param tidak valid                                             |
