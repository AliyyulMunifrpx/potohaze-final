# Klien / customer

Daftar klien milik tiap fotografer: nama, kontak, Instagram, alamat, asal klien, instansi, catatan. Klien **tidak harus punya booking** (calon klien / prospek boleh dicatat dulu), dan satu klien bisa punya banyak booking, jadi kelihatan siapa yang repeat order.

## Hubungan dengan booking

- Booking punya `customer_id` (boleh `null`).
- Saat membuat booking ada dua cara:
  1. **Pilih klien yang sudah ada**: kirim `customer_id`. Nama, WA, dan asal klien di booking disalin dari klien. Field `name` / `whatsapp` / `client_source` **tidak boleh** dikirim bareng `customer_id`.
  2. **Lewat nomor WA**: kirim `whatsapp` dan `client_source`. Backend mencari klien dengan nomor WA yang sama. Kalau ada, klien itu dipakai (datanya **tidak ditimpa**) dan nama booking **otomatis nama klien**: `name` dilarang dikirim (`BOOKING_NAME_FORBIDDEN`). Kalau belum ada, `name` wajib dan klien dibuat otomatis (ikut kuota klien).
- Pembuatan booking dan klien berjalan dalam **satu transaksi**: kalau booking gagal dibuat, klien baru ikut batal.
- Booking menyimpan **salinan** nama / WA / asal klien. Mengubah data klien tidak mengubah booking lama (sama seperti nama & harga paket yang di-snapshot).
- Hapus klien: ditolak kalau sudah punya booking (`CUSTOMER_HAS_BOOKINGS`), kecuali `?force=true`; booking tetap ada, `customer_id` jadi `null`.

## Aturan data

| Field          | Aturan                                                                                                                                                                                                                          |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`         | wajib, maks 100                                                                                                                                                                                                                 |
| `whatsapp`     | opsional, dinormalisasi ke `08xxxxxxxxxx` (`+62 812-..` / `62812..` jadi `0812..`). **Unik per user**: nomor yang sama (format apa pun) ditolak `CUSTOMER_WHATSAPP_EXISTS`, `details` berisi `customer_id` klien yang sudah ada |
| `email`        | opsional, huruf kecil                                                                                                                                                                                                           |
| `instagram`    | opsional; `@budi.foto`, `budi.foto`, atau URL instagram.com semuanya disimpan jadi `budi.foto`                                                                                                                                  |
| `address`      | alamat tempat tinggal, maks 1000                                                                                                                                                                                                |
| `source`       | asal klien ("Instagram", "Teman", ...), maks 100                                                                                                                                                                                |
| `organization` | kampus / instansi / perusahaan, maks 150. Diisi otomatis dari `university_or_agency` booking kalau masih kosong (lihat [booking-integration.md](booking-integration.md#organization-dari-booking))                              |
| `note`         | catatan, maks 2000                                                                                                                                                                                                              |

`""` atau `null` mengosongkan field opsional.

Plan: semua akun boleh baca dan menulis klien. **Kuota**: akun free (belum pilih plan, atau trial / PRO sudah habis) maksimal **3 klien**, termasuk klien yang dibuat otomatis lewat booking; trial dan PRO tanpa batas. Kalau plan turun dan klien melebihi 3, klien yang ada tetap bisa dikelola; hanya klien baru yang ditolak sampai jumlahnya di bawah 3. Menghapus booking **tidak** menghapus klien. Kuota klien dan kuota booking berdiri sendiri: kuota booking habis tapi kuota klien masih sisa, klien tetap bisa dibuat (tapi belum bisa dibuatkan booking). Detail: [kuota plan](../plan/quota.md). Batas pengaman 10.000 klien per user (ubah di `config/customer.js`).

## Endpoint

| Method | URL                      | Doc                      |
| ------ | ------------------------ | ------------------------ |
| POST   | `/api/customers`         | [create.md](create.md)   |
| GET    | `/api/customers`         | [list.md](list.md)       |
| GET    | `/api/customers/sources` | [sources.md](sources.md) |
| GET    | `/api/customers/:id`     | [detail.md](detail.md)   |
| PATCH  | `/api/customers/:id`     | [update.md](update.md)   |
| DELETE | `/api/customers/:id`     | [delete.md](delete.md)   |

Perubahan di endpoint booking: [booking-integration.md](booking-integration.md).

## Error code

| Status | Code                       | Arti                                                                                                       |
| ------ | -------------------------- | ---------------------------------------------------------------------------------------------------------- |
| 404    | `CUSTOMER_NOT_FOUND`       | klien nggak ada / bukan milik user                                                                         |
| 409    | `CUSTOMER_WHATSAPP_EXISTS` | `details: { customer_id, name }`                                                                           |
| 409    | `CUSTOMER_HAS_BOOKINGS`    | `details: { booking_count }`                                                                               |
| 400    | `CUSTOMER_INCOMPLETE`      | (saat buat booking) klien belum punya WA / asal klien; `details: { missing: ["whatsapp", "source"] }`      |
| 403    | `CUSTOMER_LIMIT_REACHED`   | kuota klien plan habis, `details: { resource: "customer", limit, plan }`                                   |
| 400    | `CUSTOMER_LIMIT_REACHED`   | batas pengaman 10.000, `details: { max }`                                                                  |
| 400    | `BOOKING_NAME_FORBIDDEN`   | (saat buat / edit booking) nama dikirim padahal klien sudah ada, `details: { customer_id, customer_name }` |
| 400    | `NAME_REQUIRED`            | (saat buat booking) nomor WA belum ada di daftar klien dan `name` kosong                                   |
| 400    | pesan validasi Joi         | body / query tidak valid                                                                                   |
