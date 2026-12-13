# Workflow (tahap pengerjaan)

Workflow = daftar tahap kerja milik tiap user, misalnya *Seleksi foto → Editing → Cetak → Pengiriman*. Tiap booking otomatis punya satu baris progres per tahap: `deadline` dan `finish_at`.

Ada dua bagian:

| Bagian | Endpoint | Fungsi |
|---|---|---|
| Master workflow | `/api/workflows` | atur daftar & urutan tahap |
| Progres per booking | `/api/bookings/:id/workflows` | isi deadline / selesai |

## Aturan

- Tahap bersifat per user (user lain tidak bisa lihat / ubah).
- Booking baru otomatis dapat semua tahap user saat itu. Tahap baru yang dibuat belakangan otomatis ditambahkan ke booking yang masih berjalan (deadline kosong), **kecuali** booking `CANCELLED` dan `COMPLETED`.
- `order` diatur server: tahap baru ada di urutan terakhir. Ubah urutan lewat endpoint reorder (kirim semua id sekaligus).
- Kuota: akun free maksimal **5** tahap (`403 WORKFLOW_LIMIT_REACHED`), PRO / trial tanpa batas plan tapi batas pengaman **30** tahap per user (`400 WORKFLOW_LIMIT_REACHED`, `details.max`). Plan turun: tahap tetap ada. Lihat [kuota plan](../plan/quota.md).
- Hapus tahap: kalau sudah ada booking yang mengisi `finish_at` (tahap sudah ditandai selesai) pada tahap itu, ditolak (`WORKFLOW_IN_USE`) kecuali `?force=true`. Dengan `force`, tahap beserta progres di semua booking ikut terhapus. FE sebaiknya konfirmasi dulu.
- Status booking mengikuti tahap: semua tahap selesai -> `COMPLETED` (aturan lengkap di [pipeline](../pipeline/overview.md#selesai--booking-completed)). Menghapus tahap yang belum selesai bisa membuat booking langsung `COMPLETED` (sisa tahapnya sudah selesai semua). Menambah tahap baru **tidak** menambah baris tahap ke booking `COMPLETED` / `CANCELLED` dan tidak membuka lagi booking `COMPLETED`.
- Link Drive untuk klien memilih foto dikelola di [gallery](../gallery/overview.md), per booking.
- `deadline` / `finish_at` wajib pakai offset zona waktu, lihat [datetime-timezone.md](../general/datetime-timezone.md).
- Plan: tanpa cek plan (akun free boleh menulis), pembatasannya lewat kuota di atas.
- Detail booking (`GET /bookings/:id`) **tidak** menyertakan tahap; ambil terpisah lewat `GET /bookings/:id/workflows`.

## Endpoint

| Method | URL | Doc |
|---|---|---|
| GET | `/api/workflows` | [list-workflows.md](list-workflows.md) |
| POST | `/api/workflows` | [create-workflow.md](create-workflow.md) |
| PATCH | `/api/workflows/:id` | [update-workflow.md](update-workflow.md) |
| PUT | `/api/workflows/order` | [reorder-workflows.md](reorder-workflows.md) |
| DELETE | `/api/workflows/:id` | [delete-workflow.md](delete-workflow.md) |
| GET | `/api/bookings/:id/workflows` | [booking-workflows.md](booking-workflows.md) |
| PATCH | `/api/bookings/:id/workflows/:workflowBookingId` | [booking-workflows.md](booking-workflows.md) |

## Error code

| Status | Code | Arti |
|---|---|---|
| 404 | `WORKFLOW_NOT_FOUND` | tahap tidak ada / bukan milik user |
| 404 | `BOOKING_NOT_FOUND` | booking tidak ada / bukan milik user |
| 404 | `WORKFLOW_BOOKING_NOT_FOUND` | baris progres tidak ada di booking itu |
| 403 | `WORKFLOW_LIMIT_REACHED` | kuota free, `details: { resource, limit, plan }` |
| 400 | `WORKFLOW_LIMIT_REACHED` | batas pengaman, `details: { max: 30 }` |
| 400 | `WORKFLOW_ORDER_MISMATCH` | daftar id reorder tidak sama persis dengan tahap milik user |
| 409 | `WORKFLOW_IN_USE` | `details: { used_in_bookings }` |
| 400 | pesan validasi Joi | body / param tidak valid |
