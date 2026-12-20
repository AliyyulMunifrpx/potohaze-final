# Tracking progres untuk klien

Klien fotografer bisa cek progres foto mereka lewat **satu link publik tanpa login**, misalnya `https://app.contoh.com/track/Xk3...`. Isinya diambil dari tahap [workflow](../workflow/overview.md) booking itu: Seleksi foto → Editing → Cetak → dst, lengkap dengan deadline dan link drive per tahap.

## Cara kerja

- Link **per booking** dan **mati secara default**. Fotografer menyalakannya sendiri per booking.
- Isi link = token acak 192 bit (32 karakter, tidak bisa ditebak). FE membuat URL-nya sendiri: `${window.location.origin}/track/${token}`.
- Dimatikan = link langsung 404, dinyalakan lagi = link yang sama. **Regenerate** = token baru, link lama mati (kalau link bocor / diteruskan ke orang yang salah).
- Status tahap dihitung server: tahap dengan `finish_at` = `DONE`; tahap pertama (urut `order`) yang belum selesai = `IN_PROGRESS`; sisanya `PENDING`. Booking `CANCELLED` tidak punya tahap `IN_PROGRESS`.

## Yang ditampilkan ke klien

Nama usaha (+ slug compro kalau sudah publish, untuk tombol "Lihat profil"), nama klien, jenis sesi, paket, jadwal, lokasi, status booking, serta tahap (nama, status, deadline, waktu selesai, link drive) dan ringkasan progres.

**Tidak ikut** (disengaja): nomor WhatsApp, harga & pembayaran, catatan internal, nama fotografer / editor, checklist.

## Endpoint

| Method | URL                                     | Auth      | Doc                                                     |
| ------ | --------------------------------------- | --------- | ------------------------------------------------------- |
| GET    | `/api/bookings/:id/tracking`            | cookie    | [get-tracking.md](user/get-tracking.md)                 |
| PUT    | `/api/bookings/:id/tracking`            | cookie    | [set-tracking.md](user/set-tracking.md)                 |
| POST   | `/api/bookings/:id/tracking/regenerate` | cookie    | [regenerate-tracking.md](user/regenerate-tracking.md)   |
| GET    | `/api/public/tracking/:token`           | tidak ada | [get-public-tracking.md](public/get-public-tracking.md) |

## Plan

Bebas untuk semua akun, termasuk free: tidak ada cek plan dan tidak ada kuota (menyalakan, mematikan, regenerate). Kalau plan akun habis, link yang sudah menyala tetap hidup (`PUBLIC_TRACKING_REQUIRES_ACTIVE_PLAN = false`; jangan diubah ke `true`, karena akun free akan ikut dianggap tidak aktif dan link-nya jadi 404).

## Setup

- Schema: tambah 2 kolom di `booking` (`prisma/tracking-additions.prisma`), lalu migrate.
- Route: ganti `route/user/booking-route.js` dan `route/public/index.js` dengan versi di paket ini (sudah kumulatif sampai checklist & compro).
- Konfigurasi di `config/tracking.js`: `PUBLIC_TRACKING_REQUIRES_ACTIVE_PLAN` (default `false`: link tetap hidup walau langganan fotografer habis).
- Pasang rate limit di prefix `/api/public` (sudah disarankan untuk compro).

## Catatan frontend

- Halaman `/track/[token]` sebaiknya: `<meta name="robots" content="noindex">` dan `referrerPolicy="no-referrer"` pada link keluar, supaya token tidak ikut terbawa.
- Waktu (`deadline`, `finish_at`, `start_at`) dalam UTC; tampilkan di zona waktu browser klien, atau zona lokasi sesi kalau mau konsisten ([datetime-timezone.md](../general/datetime-timezone.md)).
- Halaman ini bisa di-poll tiap beberapa menit atau cukup refresh manual; datanya tidak di-cache (`no-store`).
