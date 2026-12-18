# Checklist persiapan

Daftar hal yang harus disiapkan sebelum berangkat (kamera, baterai cadangan, memory card, ...). Ada dua lapis:

| Lapis                                                 | Fungsi                                           |
| ----------------------------------------------------- | ------------------------------------------------ |
| **Template** (`/api/checklist-template`)              | daftar bawaan milik user, dipakai semua booking  |
| **Checklist booking** (`/api/bookings/:id/checklist`) | daftar milik satu booking, dengan status centang |

## Cara kerja

Template **disalin** ke booking saat booking dibuat (sama seperti paket yang di-snapshot). Setelah itu checklist booking berdiri sendiri:

- Tambah / hapus / ubah / urutkan item di satu booking **tidak** mengubah template maupun booking lain. Contoh: booking pantai menambah "Bola pantai", booking gunung menambah "Tenda" dan menghapus "Payung", masing-masing tanpa menyentuh yang lain.
- Mengubah template **tidak** mengubah booking yang sudah ada. Kalau mau, tekan **"Tambahkan dari template"** di booking itu (`POST /bookings/:id/checklist/apply-template`): item template yang belum ada ditambahkan, yang sudah ada tidak diubah atau dihapus.

## Aturan

- Judul item 1–150 karakter. Maks **100** item per template dan per booking (batas pengaman, `400 CHECKLIST_LIMIT_REACHED`).
- **Kuota plan.** Akun free (belum pilih plan, atau trial / PRO sudah habis): maks **7 item template**, dan **tidak boleh menambah item custom ke booking** (`POST /bookings/:id/checklist` ditolak). Trial dan PRO tanpa batas. Item yang sudah ada tetap bisa dikelola walau melebihi kuota (misal setelah plan turun): lihat, ubah judul, urutkan, centang, hapus. Yang ditolak hanya **menambah** item. Salinan template yang ikut saat booking dibuat dan tombol **"Tambahkan dari template"** (`apply-template`) tetap boleh untuk akun free. Detail: [kuota plan](../plan/quota.md).
- `is_done` per item; `done_at` mencatat kapan pertama kali dicentang. Menghapus centang mengosongkan `done_at`.
- Response checklist booking selalu membawa `summary: { total, done }` untuk indikator "5/8" atau progress bar.
- Menghapus booking ikut menghapus checklist-nya.
- Plan: semua akun boleh baca, mencentang, mengubah, dan menghapus. Menambah item dibatasi kuota di atas.

## Perubahan di `booking-service.js` (wajib, biar template tersalin ke booking baru)

Di fungsi `create`, sebelum `prisma.booking.create`:

```js
// checklist template milik user disalin ke booking ini (bebas diubah per booking)
const checklistTemplate = await prisma.checklistTemplateItem.findMany({
  where: { user_id: user.id },
  select: { title: true },
  orderBy: { order: "asc" },
});
```

Lalu di dalam `data` (di samping `workflow_booking`):

```js
      checklist_item: {
        create: checklistTemplate.map((t, i) => ({ title: t.title, order: i + 1 })),
      },
```

Booking yang sudah ada sebelum fitur ini punya checklist kosong; user bisa menekan "Tambahkan dari template".

## Endpoint

| Method | URL                                          | Doc                                                    |
| ------ | -------------------------------------------- | ------------------------------------------------------ |
| GET    | `/api/checklist-template`                    | [template/list.md](template/list.md)                   |
| POST   | `/api/checklist-template`                    | [template/add.md](template/add.md)                     |
| PATCH  | `/api/checklist-template/:id`                | [template/update.md](template/update.md)               |
| PUT    | `/api/checklist-template/order`              | [template/reorder.md](template/reorder.md)             |
| DELETE | `/api/checklist-template/:id`                | [template/delete.md](template/delete.md)               |
| GET    | `/api/bookings/:id/checklist`                | [booking/list.md](booking/list.md)                     |
| POST   | `/api/bookings/:id/checklist`                | [booking/add.md](booking/add.md)                       |
| PATCH  | `/api/bookings/:id/checklist/:itemId`        | [booking/update.md](booking/update.md)                 |
| DELETE | `/api/bookings/:id/checklist/:itemId`        | [booking/delete.md](booking/delete.md)                 |
| PUT    | `/api/bookings/:id/checklist/order`          | [booking/reorder.md](booking/reorder.md)               |
| POST   | `/api/bookings/:id/checklist/apply-template` | [booking/apply-template.md](booking/apply-template.md) |

## Setup

1. Tambahkan model dari `prisma/checklist-additions.prisma` ke `schema.prisma` (+ relasi di model `user` dan `booking`), lalu migrate.
2. Merge `route/user/index.js` (mount `/checklist-template`) dan `route/user/booking-route.js` (route checklist).
3. Terapkan perubahan `booking-service.js` di atas.

## Error code

| Status | Code                       | Arti                                                                                                                                                    |
| ------ | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 404    | `BOOKING_NOT_FOUND`        | booking tidak ada / bukan milik user                                                                                                                    |
| 404    | `CHECKLIST_ITEM_NOT_FOUND` | item tidak ada (di template milik user / di booking itu)                                                                                                |
| 403    | `CHECKLIST_LIMIT_REACHED`  | kuota plan: `details: { resource: "checklist_template" \| "booking_checklist_item", limit, plan }`. Item custom per booking untuk akun free: `limit: 0` |
| 400    | `CHECKLIST_LIMIT_REACHED`  | batas pengaman, `details: { max: 100 }`                                                                                                                 |
| 400    | `CHECKLIST_ORDER_MISMATCH` | daftar id reorder tidak sama persis dengan item yang ada                                                                                                |
| 400    | pesan validasi Joi         | judul kosong / terlalu panjang, id salah, body kosong                                                                                                   |
