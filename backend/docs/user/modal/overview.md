# Modal booking

Biaya modal yang dikeluarkan fotografer untuk satu booking: uang bensin, tiket masuk tempat foto (wisata), sewa kostum, makan kru, dll. Dari sini keluar **keuntungan per booking**.

Ada dua lapis (sama seperti [checklist](../checklist/overview.md)):

| Lapis                                         | Fungsi                                                                             |
| --------------------------------------------- | ---------------------------------------------------------------------------------- |
| **Template** (`/api/modal-template`)          | daftar modal bawaan milik user (nama + nominal bawaan), dipakai semua booking baru |
| **Modal booking** (`/api/bookings/:id/modal`) | daftar modal milik satu booking, nominalnya bisa beda per booking                  |

## Keuntungan

```
profit = total_price booking  -  total_modal
```

- `total_price` = harga paket + biaya tambahan (sudah dihitung server, lihat [booking](../booking/overview.md)).
- `total_modal` = jumlah `amount` semua item modal booking itu.
- Dihitung **saat dibaca**, jadi ikut berubah kalau biaya tambahan / paket booking berubah.
- Dihitung dari **harga booking**, bukan dari uang yang sudah dibayar klien.
- **Tidak ada batas nominal.** Modal boleh lebih besar dari harga booking, `profit` jadi **negatif** (rugi) dan tetap dicatat.
- Booking tanpa item modal: `total_modal: 0`, `profit = total_price`.

`total_modal` dan `profit` muncul di:

- `GET /api/bookings` (tiap baris, [list-bookings](../booking/list-bookings.md))
- `GET /api/bookings/:id` dan semua endpoint booking yang mengembalikan detail ([get-booking](../booking/get-booking.md))
- Response endpoint modal booking (`summary`)

## Cara kerja template

Template **disalin** ke booking saat booking dibuat (nama + nominal bawaan). Setelah itu modal booking berdiri sendiri:

- Tambah / ubah nominal / hapus / urutkan item di satu booking **tidak** mengubah template maupun booking lain.
- Mengubah atau menghapus template **tidak** mengubah booking yang sudah ada.
- Booking yang dibuat sebelum fitur ini (atau sebelum template diisi) punya modal kosong; tekan **"Tambahkan dari template"** (`POST /bookings/:id/modal/apply-template`): item template yang belum ada ditambahkan (dicocokkan lewat **nama**, tanpa beda huruf besar / kecil), yang sudah ada tidak diubah, dihapus, atau ditimpa nominalnya.

## Aturan

- Nama item 1–150 karakter. `amount` = rupiah bulat **0 – 500.000.000** per item (nggak boleh negatif / desimal). Template: `amount` default `0` kalau nggak dikirim; item booking: `amount` wajib.
- Maks **100** item per template dan per booking (batas pengaman, `400 MODAL_LIMIT_REACHED`).
- **Kuota plan.** Akun free (belum pilih plan, atau trial / PRO sudah habis): maks **7 item template**, dan **tidak boleh menambah item custom ke booking** (`POST /bookings/:id/modal` ditolak). Trial dan PRO tanpa batas. Item yang sudah ada tetap bisa dikelola walau melebihi kuota (misal setelah plan turun): lihat, ubah nama / nominal, urutkan, hapus. Yang ditolak hanya **menambah**. Salinan template saat booking dibuat dan **"Tambahkan dari template"** tetap boleh untuk akun free. Detail: [kuota plan](../plan/quota.md).
- Booking `CANCELLED` tetap bisa dicatat modalnya (mis. DP vendor yang hangus).
- Menghapus booking ikut menghapus modalnya.
- Semua response modal booking membawa `summary: { total_price, total_modal, profit }`.

## Endpoint

| Method | URL                                      | Doc                                                    |
| ------ | ---------------------------------------- | ------------------------------------------------------ |
| GET    | `/api/modal-template`                    | [template/list.md](template/list.md)                   |
| POST   | `/api/modal-template`                    | [template/add.md](template/add.md)                     |
| PATCH  | `/api/modal-template/:id`                | [template/update.md](template/update.md)               |
| PUT    | `/api/modal-template/order`              | [template/reorder.md](template/reorder.md)             |
| DELETE | `/api/modal-template/:id`                | [template/delete.md](template/delete.md)               |
| GET    | `/api/bookings/:id/modal`                | [booking/list.md](booking/list.md)                     |
| POST   | `/api/bookings/:id/modal`                | [booking/add.md](booking/add.md)                       |
| PATCH  | `/api/bookings/:id/modal/:itemId`        | [booking/update.md](booking/update.md)                 |
| DELETE | `/api/bookings/:id/modal/:itemId`        | [booking/delete.md](booking/delete.md)                 |
| PUT    | `/api/bookings/:id/modal/order`          | [booking/reorder.md](booking/reorder.md)               |
| POST   | `/api/bookings/:id/modal/apply-template` | [booking/apply-template.md](booking/apply-template.md) |

## Error code

| Status | Code                   | Arti                                                                                                                                            |
| ------ | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| 404    | `BOOKING_NOT_FOUND`    | booking tidak ada / bukan milik user                                                                                                            |
| 404    | `MODAL_ITEM_NOT_FOUND` | item tidak ada (di template milik user / di booking itu)                                                                                        |
| 403    | `MODAL_LIMIT_REACHED`  | kuota plan: `details: { resource: "modal_template" \| "booking_modal_item", limit, plan }`. Item custom per booking untuk akun free: `limit: 0` |
| 400    | `MODAL_LIMIT_REACHED`  | batas pengaman, `details: { max: 100 }`                                                                                                         |
| 400    | `MODAL_ORDER_MISMATCH` | daftar id reorder tidak sama persis dengan item yang ada                                                                                        |
| 400    | pesan validasi Joi     | nama kosong / terlalu panjang, `amount` negatif / desimal / > 500.000.000, id salah, body kosong                                                |

## Catatan frontend

- Tampilkan `profit` dengan warna beda kalau negatif (rugi).
- Dari `GET /api/subscription` → `limits.modal_template` dan `limits.booking_modal_item`: sembunyikan / kunci tombol "Tambah item" di booking kalau `booking_modal_item === 0`, tapi tetap tampilkan "Tambahkan dari template".
